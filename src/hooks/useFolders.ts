import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MailFolder = {
  id: string;
  name: string;
  color: string;
};

export function useFolders(userId: string | null) {
  const [folders, setFolders] = useState<MailFolder[]>([]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("mail_folders")
      .select("id, name, color")
      .order("name", { ascending: true });
    setFolders((data as MailFolder[] | null) ?? []);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(
    async (name: string, color = "#3b82f6") => {
      if (!userId) return { error: "Utente non autenticato" };
      const { error } = await supabase
        .from("mail_folders")
        .insert({ user_id: userId, name: name.trim(), color });
      await refresh();
      return { error: error?.message ?? null };
    },
    [userId, refresh],
  );

  const rename = useCallback(
    async (id: string, name: string) => {
      const { error } = await supabase.from("mail_folders").update({ name: name.trim() }).eq("id", id);
      await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("mail_folders").delete().eq("id", id);
      await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  return { folders, refresh, create, rename, remove };
}
