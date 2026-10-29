import { supabase } from "@/integrations/supabase/client";
import { isMfaSessionVerified } from "@/lib/mfa-session";

/**
 * True quando l'account ha la verifica in due passaggi attiva
 * ma la sessione corrente non l'ha ancora superata.
 */
export async function mfaPending(): Promise<boolean> {
  try {
    return !(await isMfaSessionVerified(supabase));
  } catch {
    // An unavailable verification must never open the mailbox.
    return true;
  }
}
