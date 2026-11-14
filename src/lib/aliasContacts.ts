import { supabase } from "@/integrations/supabase/client";
import { twinMailAddresses } from "@/lib/site-edition";

/**
 * Assicura che tutti gli indirizzi dell'utente (indirizzo principale + alias)
 * siano presenti nella rubrica. Ritorna il numero di contatti aggiunti.
 */
export async function syncAliasContacts(userId: string | null): Promise<number> {
  if (!userId) return 0;

  const [{ data: profile }, { data: aliases }, { data: contacts }] = await Promise.all([
    supabase.from("profiles").select("mailcripty_address, email, display_name").eq("id", userId).maybeSingle(),
    supabase.from("user_aliases").select("address").eq("user_id", userId),
    supabase.from("contacts").select("address").eq("user_id", userId),
  ]);

  const existing = new Set(
    ((contacts as { address: string }[] | null) ?? []).map((c) => c.address.trim().toLowerCase()),
  );

  const own: string[] = [];
  const primary = (profile as { mailcripty_address: string | null } | null)?.mailcripty_address;
  if (primary) own.push(primary);
  for (const a of ((aliases as { address: string }[] | null) ?? [])) own.push(a.address);

  const rows = own
    .flatMap(twinMailAddresses)
    .map((a) => a.trim().toLowerCase())
    .filter((a) => a.includes("@"))
    .filter((a, i, arr) => arr.indexOf(a) === i)
    .filter((a) => !existing.has(a))
    .map((address) => ({
      user_id: userId,
      display_name:
        address === primary?.trim().toLowerCase()
          ? "Io (indirizzo principale)"
          : `Io (alias ${address.split("@")[0]})`,
      address,
      notes: "Alias personale MailCripty",
      is_favorite: true,
    }));

  if (rows.length === 0) return 0;
  const { error } = await supabase.from("contacts").insert(rows);
  return error ? 0 : rows.length;
}
