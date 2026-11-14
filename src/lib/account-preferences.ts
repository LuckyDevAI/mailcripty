import { supabase } from "@/integrations/supabase/client";
import type { SiteEdition } from "@/lib/site-edition";
import { saveChoices, storedAnswerWithTime, type Choice } from "@/lib/consent";

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

async function upsert(values: { preferred_edition?: SiteEdition; analytics_consent?: Choice; analytics_consent_at?: string }) {
  const userId = await currentUserId();
  if (!userId) return;
  await supabase.from("user_settings").upsert({ user_id: userId, ...values }, { onConflict: "user_id" });
}

export function saveEditionToAccount(edition: SiteEdition) {
  void upsert({ preferred_edition: edition }).catch(() => {});
}

export function saveConsentToAccount() {
  const local = storedAnswerWithTime("analytics");
  if (!local) return;
  void upsert({ analytics_consent: local.choice, analytics_consent_at: new Date(local.at).toISOString() }).catch(() => {});
}

/**
 * After sign-in: the account's edition wins over the device; the newest cookie answer wins
 * (so a later refusal always outranks an earlier acceptance). Missing values are pushed up.
 */
export async function syncAccountPreferences(applyEdition: (edition: SiteEdition) => void, localEdition: SiteEdition | null) {
  const userId = await currentUserId();
  if (!userId) return;
  const { data } = await supabase
    .from("user_settings")
    .select("preferred_edition, analytics_consent, analytics_consent_at")
    .eq("user_id", userId)
    .maybeSingle();
  const remoteEdition = data?.preferred_edition === "european" || data?.preferred_edition === "international" ? data.preferred_edition : null;
  if (remoteEdition) applyEdition(remoteEdition);
  else if (localEdition) saveEditionToAccount(localEdition);

  const local = storedAnswerWithTime("analytics");
  const remoteChoice = data?.analytics_consent === "granted" || data?.analytics_consent === "denied" ? data.analytics_consent : null;
  const remoteAt = data?.analytics_consent_at ? Date.parse(data.analytics_consent_at) : 0;
  if (remoteChoice && (!local || remoteAt > local.at)) saveChoices({ analytics: remoteChoice }, remoteAt || Date.now());
  else if (local && (!remoteChoice || local.at > remoteAt)) saveConsentToAccount();
}
