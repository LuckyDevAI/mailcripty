import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SignatureRow = {
  id: string;
  name: string;
  content: string;
  is_default: boolean;
  created_at: string;
};

/** Firme salvate dell'utente (nome + testo, con una predefinita). */
export function useSignatures(userId: string | null) {
  const [signatures, setSignatures] = useState<SignatureRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("mail_signatures")
      .select("id, name, content, is_default, created_at")
      .order("created_at");
    setSignatures((data as SignatureRow[] | null) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(
    async (name: string, content: string) => {
      if (!userId) return { error: "Utente non autenticato" };
      const { error } = await supabase
        .from("mail_signatures")
        .insert({ user_id: userId, name, content, is_default: signatures.length === 0 });
      if (!error) await refresh();
      return { error: error?.message ?? null };
    },
    [userId, signatures.length, refresh],
  );

  const update = useCallback(
    async (id: string, patch: { name?: string; content?: string }) => {
      const { error } = await supabase.from("mail_signatures").update(patch).eq("id", id);
      if (!error) await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("mail_signatures").delete().eq("id", id);
      if (!error) await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  const setDefault = useCallback(
    async (id: string) => {
      if (!userId) return { error: "Utente non autenticato" };
      await supabase
        .from("mail_signatures")
        .update({ is_default: false })
        .eq("user_id", userId)
        .neq("id", id);
      const { error } = await supabase
        .from("mail_signatures")
        .update({ is_default: true })
        .eq("id", id);
      if (!error) await refresh();
      return { error: error?.message ?? null };
    },
    [userId, refresh],
  );

  return { signatures, loading, refresh, create, update, remove, setDefault };
}
