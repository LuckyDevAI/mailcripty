import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { PlanTier } from "@/lib/plans";

/**
 * Gli annunci sono mostrati solo agli utenti anonimi o al piano Free.
 * Pro e Top navigano senza pubblicità.
 */
export function useAdsVisible() {
  const [visible, setVisible] = useState(false);
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    let active = true;

    const evaluate = async (userId: string | null) => {
      if (!userId) {
        if (active) {
          setVisible(true);
          setResolved(true);
        }
        return;
      }
      const { data } = await supabase
        .from("user_plans")
        .select("plan, expires_at")
        .eq("user_id", userId)
        .maybeSingle();
      const tier: PlanTier =
        data && (!data.expires_at || new Date(data.expires_at) > new Date())
          ? (data.plan as PlanTier)
          : "free";
      if (active) {
        setVisible(tier === "free");
        setResolved(true);
      }
    };

    void supabase.auth.getSession().then(({ data }) => evaluate(data.session?.user.id ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void evaluate(session?.user.id ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { visible, resolved };
}
