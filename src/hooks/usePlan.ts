import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PLANS, type PlanTier } from "@/lib/plans";

export function usePlan(userId: string | null) {
  const [tier, setTier] = useState<PlanTier>("free");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [usedBytes, setUsedBytes] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const [{ data: planRow }, { data: bytes }] = await Promise.all([
      supabase
        .from("user_plans")
        .select("plan, expires_at")
        .eq("user_id", userId)
        .maybeSingle(),
      // Summed inside the database: no message bodies cross the wire for a byte count.
      supabase.rpc("mailbox_storage_bytes"),
    ]);

    const active =
      planRow && (!planRow.expires_at || new Date(planRow.expires_at) > new Date())
        ? (planRow.plan as PlanTier)
        : "free";
    setTier(active);
    setExpiresAt(planRow?.expires_at ?? null);

    setUsedBytes(Number(bytes ?? 0));
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const plan = PLANS[tier];
  const percent = Math.min(100, (usedBytes / plan.quotaBytes) * 100);

  return { plan, tier, expiresAt, usedBytes, percent, loading, refresh };
}
