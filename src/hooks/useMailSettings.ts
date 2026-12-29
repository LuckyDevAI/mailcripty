import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MailSettings = {
  signature: string;
  signature_enabled: boolean;
  autoreply_enabled: boolean;
  autoreply_subject: string;
  autoreply_body: string;
  autoreply_from: string | null;
  autoreply_to: string | null;
  spam_filter_enabled: boolean;
  spam_severity: "permissive" | "normal" | "strict";
  /** Data del consenso al controllo AI; null = spento. */
  spam_ai_consent_at: string | null;
  spam_blocklist: string[];
  spam_safelist: string[];
  reading_pane: ReadingPane;
  trash_retention_days: number;
};

/** Posizione del riquadro di lettura nella casella. */
export type ReadingPane = "right" | "bottom" | "expanded";

const EMPTY: MailSettings = {
  signature: "",
  signature_enabled: false,
  autoreply_enabled: false,
  autoreply_subject: "Risposta automatica",
  autoreply_body: "",
  autoreply_from: null,
  autoreply_to: null,
  spam_filter_enabled: true,
  spam_severity: "normal",
  spam_ai_consent_at: null,
  spam_blocklist: [],
  spam_safelist: [],
  reading_pane: "right",
  trash_retention_days: 30,
};

export function useMailSettings(userId: string | null) {
  const [settings, setSettings] = useState<MailSettings>(EMPTY);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("user_settings")
      .select(
        "signature, signature_enabled, autoreply_enabled, autoreply_subject, autoreply_body, autoreply_from, autoreply_to, spam_filter_enabled, spam_severity, spam_ai_consent_at, spam_blocklist, spam_safelist, reading_pane, trash_retention_days",
      )
      .eq("user_id", userId)
      .maybeSingle();
    setSettings((data as MailSettings | null) ?? EMPTY);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (patch: Partial<MailSettings>) => {
      if (!userId) return { error: "Utente non autenticato" };
      setSettings((current) => ({ ...current, ...patch }));
      // Solo i campi cambiati: un'altra sezione non deve ripristinare un consenso revocato.
      const { error } = await supabase
        .from("user_settings")
        .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
      return { error: error?.message ?? null };
    },
    [userId],
  );

  return { settings, loading, save, refresh };
}
