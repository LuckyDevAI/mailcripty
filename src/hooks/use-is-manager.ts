import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** True se l'account ha il ruolo Manager approvato dall'amministratore. */
export function useIsManager(userId: string | null | undefined): boolean {
  const [isManager, setIsManager] = useState(false);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    void supabase
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "manager")
      .maybeSingle()
      .then(({ data }) => { if (alive) setIsManager(Boolean(data)); });
    return () => { alive = false; };
  }, [userId]);
  return isManager;
}
