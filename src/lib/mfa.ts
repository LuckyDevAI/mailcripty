import { supabase } from "@/integrations/supabase/client";

/**
 * True quando l'account ha la verifica in due passaggi attiva
 * ma la sessione corrente non l'ha ancora superata.
 */
export async function mfaPending(): Promise<boolean> {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return false;
  return data.nextLevel === "aal2" && data.nextLevel !== data.currentLevel;
}
