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
    const [{ data: planRow }, { data: msgs }] = await Promise.all([
      supabase
        .from("user_plans")
        .select("plan, expires_at")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("messages")
        .select("ciphertext, encrypted_aes_key, sender_ciphertext, sender_encrypted_aes_key"),
    ]);

    const active =
      planRow && (!planRow.expires_at || new Date(planRow.expires_at) > new Date())
        ? (planRow.plan as PlanTier)
        : "free";
    setTier(active);
    setExpiresAt(planRow?.expires_at ?? null);

    const total = (msgs ?? []).reduce(
      (sum, m) =>
        sum +
        (m.ciphertext?.length ?? 0) +
        (m.encrypted_aes_key?.length ?? 0) +
        (m.sender_ciphertext?.length ?? 0) +
        (m.sender_encrypted_aes_key?.length ?? 0),
      0,
    );
    setUsedBytes(total);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const plan = PLANS[tier];
  const percent = Math.min(100, (usedBytes / plan.quotaBytes) * 100);

  return { plan, tier, expiresAt, usedBytes, percent, loading, refresh };
}
