import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActiveAccount } from "./active-account-middleware";
import { CANARY_PUBLIC_KEY, canaryOverdue, nextCanary, romeToday } from "./warrant-canary";

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("Accesso riservato agli amministratori");
}

/** Pubblica: gli stessi dati di /canary.json. */
export const getWarrantCanary = createServerFn({ method: "GET" }).handler(async () => {
  const { readCanary } = await import("./warrant-canary.server");
  const canary = await readCanary();
  return { ...canary, overdue: canaryOverdue(canary.expiresOn, romeToday()), publicKey: CANARY_PUBLIC_KEY };
});

export const prepareCanaryRenewal = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { readCanary } = await import("./warrant-canary.server");
    return nextCanary(await readCanary(), romeToday());
  });

const yes = z.literal(true);
export const canaryRenewalInput = z.object({
  version: z.number().int(),
  issuedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  confirmations: z.tuple([yes, yes, yes, yes]),
  finalConfirmation: yes,
  // Firma Ed25519: 64 byte, sempre 88 caratteri in base64.
  signature: z.string().transform((s) => s.replace(/\s+/g, "")).pipe(z.string().regex(/^[A-Za-z0-9+/]{86}==$/, "Firma non valida")),
});

export const publishCanaryRenewal = createServerFn({ method: "POST" })
  .middleware([requireActiveAccount])
  .inputValidator((d: unknown) => canaryRenewalInput.parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { publishCanary } = await import("./warrant-canary.server");
    const published = await publishCanary(data, CANARY_PUBLIC_KEY, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: me } = await supabaseAdmin.from("profiles").select("email").eq("id", context.userId).maybeSingle();
    await supabaseAdmin.from("admin_audit_log").insert({
      actor_id: context.userId, actor_email: me?.email ?? null, action: "canary_renew",
      details: { version: published.version, issuedOn: published.issuedOn },
    });
    return published;
  });
