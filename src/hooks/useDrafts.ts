import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { encryptMessage } from "@/lib/crypto";

export type DraftRow = {
  id: string;
  iv: string | null;
  ciphertext: string | null;
  encrypted_aes_key: string | null;
  key_id: string | null;
  scheduled_at: string | null;
  updated_at: string;
};

export type DraftContent = { to: string; subject: string; body: string };

export function useDrafts(userId: string | null) {
  const [drafts, setDrafts] = useState<DraftRow[]>([]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("drafts")
      .select("id, iv, ciphertext, encrypted_aes_key, key_id, scheduled_at, updated_at")
      .order("updated_at", { ascending: false });
    setDrafts((data as DraftRow[] | null) ?? []);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Salva (o aggiorna) una bozza cifrata con la chiave pubblica dell'utente stesso. */
  const save = useCallback(
    async (
      content: DraftContent,
      publicKeyJwk: string,
      draftId: string | null,
      scheduledAt: string | null,
    ): Promise<string | null> => {
      if (!userId) return null;
      const env = await encryptMessage(JSON.stringify(content), publicKeyJwk);
      const payload = {
        user_id: userId,
        iv: env.iv,
        ciphertext: env.ciphertext,
        encrypted_aes_key: env.encryptedAesKey,
        key_id: env.keyId ?? null,
        scheduled_at: scheduledAt,
        updated_at: new Date().toISOString(),
      };
      if (draftId) {
        await supabase.from("drafts").update(payload).eq("id", draftId);
        void refresh();
        return draftId;
      }
      const { data } = await supabase.from("drafts").insert(payload).select("id").single();
      void refresh();
      return (data?.id as string | undefined) ?? null;
    },
    [userId, refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      await supabase.from("drafts").delete().eq("id", id);
      setDrafts((prev) => prev.filter((d) => d.id !== id));
    },
    [],
  );

  return { drafts, refresh, save, remove };
}
