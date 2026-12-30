import {
  INITIAL_CANARY,
  canaryOverdue,
  dueCanaryReminder,
  italianDate,
  nextCanary,
  romeToday,
  type CanaryDeclaration,
} from "./warrant-canary";

/** Ultima dichiarazione pubblicata. Un errore di lettura non viene mai mascherato con dati vecchi. */
export async function readCanary(): Promise<CanaryDeclaration> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("warrant_canary_declarations")
    .select("version, issued_on, expires_on, statements, payload, signature")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Dichiarazione non disponibile");
  if (!data) return INITIAL_CANARY;
  return {
    version: data.version,
    issuedOn: data.issued_on,
    expiresOn: data.expires_on,
    statements: data.statements as string[],
    payload: data.payload,
    signature: data.signature,
  };
}

export async function verifyCanarySignature(payload: string, signature: string, publicKey: string): Promise<boolean> {
  try {
    const bytes = (value: string) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("spki", bytes(publicKey), { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "Ed25519" }, key, bytes(signature), new TextEncoder().encode(payload));
  } catch {
    return false;
  }
}

/** Il testo viene ricostruito qui: dal browser arrivano solo conferme, data, versione e firma. */
export async function publishCanary(
  input: { version: number; issuedOn: string; signature: string },
  publicKey: string | null,
  userId: string,
): Promise<CanaryDeclaration> {
  if (!publicKey) throw new Error("Manca la chiave pubblica: il rinnovo non può essere verificato.");
  const next = nextCanary(await readCanary(), romeToday());
  if (input.version !== next.version || input.issuedOn !== next.issuedOn) {
    throw new Error("Il testo preparato non è più attuale: premi di nuovo «Prepara rinnovo» e rifai la firma.");
  }
  if (!(await verifyCanarySignature(next.payload, input.signature, publicKey))) {
    throw new Error("La firma non corrisponde al testo e alla chiave pubblica.");
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("warrant_canary_declarations").insert({
    version: next.version,
    issued_on: next.issuedOn,
    expires_on: next.expiresOn,
    statements: next.statements,
    payload: next.payload,
    signature: input.signature,
    published_by: userId,
  });
  if (error) {
    throw new Error(error.code === "23505" ? "Oggi è già stato pubblicato un rinnovo." : "Rinnovo non salvato, riprova.");
  }
  return { ...next, signature: input.signature };
}

/** Solo promemoria agli amministratori: qui non si rinnova mai nulla. */
export async function remindCanary(now = new Date()): Promise<{ sent: number }> {
  const today = romeToday(now);
  const current = await readCanary();
  const kind = dueCanaryReminder(current.expiresOn, today);
  if (!kind) return { sent: 0 };

  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: done, error } = await db
    .from("warrant_canary_reminders").select("version").eq("version", current.version).eq("kind", kind).maybeSingle();
  if (error) throw new Error("Registro promemoria non disponibile");
  if (done) return { sent: 0 };

  const { data: roles, error: rolesError } = await db.from("user_roles").select("user_id").eq("role", "admin");
  if (rolesError || !roles?.length) throw new Error("Nessun amministratore a cui scrivere");
  const { data: people, error: peopleError } = await db
    .from("profiles").select("id, email").in("id", roles.map((r) => r.user_id));
  if (peopleError || !people?.length) throw new Error("Nessun amministratore a cui scrivere");

  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  let sent = 0;
  for (const person of people) {
    if (!person.email) continue;
    const result = await sendTemplateEmail("canary-reminder", person.email, {
      templateData: {
        expiresOn: italianDate(current.expiresOn),
        state: canaryOverdue(current.expiresOn, today) ? "overdue" : today === current.expiresOn ? "today" : "soon",
      },
      idempotencyKey: `canary-reminder-${current.version}-${kind}-${person.id}`,
    });
    if (result.sent) sent++;
  }
  if (!sent) throw new Error("Promemoria non consegnabile");
  const { error: saveError } = await db.from("warrant_canary_reminders").insert({ version: current.version, kind });
  if (saveError) throw new Error("Promemoria inviato ma non registrato");
  return { sent };
}
