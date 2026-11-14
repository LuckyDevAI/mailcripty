import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { syncAliasContacts } from "@/lib/aliasContacts";

export type Contact = {
  id: string;
  display_name: string;
  address: string;
  notes: string | null;
  is_favorite: boolean;
};

export type ContactExtra = {
  first_name?: string | null;
  last_name?: string | null;
  company?: string | null;
  job_title?: string | null;
  phone_prefix?: string | null;
  phone?: string | null;
  street?: string | null;
  city?: string | null;
  postal_code?: string | null;
  country?: string | null;
  birthday_day?: number | null;
  birthday_month?: number | null;
  birthday_year?: number | null;
  labels?: string[];
};

export function useContacts(userId: string | null) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    await syncAliasContacts(userId);
    const { data } = await supabase
      .from("contacts")
      .select("id, display_name, address, notes, is_favorite")
      .order("is_favorite", { ascending: false })
      .order("display_name", { ascending: true });
    setContacts((data as Contact[] | null) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (input: {
      display_name: string;
      address: string;
      notes?: string | null;
      extra?: ContactExtra;
    }) => {
      if (!userId) return { error: "Utente non autenticato" };
      const { error } = await supabase.from("contacts").insert({
        user_id: userId,
        display_name: input.display_name.trim(),
        address: input.address.trim().toLowerCase(),
        notes: input.notes?.trim() || null,
        ...(input.extra ?? {}),
      });
      await refresh();
      return { error: error?.message ?? null };
    },
    [userId, refresh],
  );

  const update = useCallback(
    async (id: string, patch: Partial<Omit<Contact, "id">>) => {
      const { error } = await supabase.from("contacts").update(patch).eq("id", id);
      await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      await refresh();
      return { error: error?.message ?? null };
    },
    [refresh],
  );

  return { contacts, loading, refresh, add, update, remove };
}
