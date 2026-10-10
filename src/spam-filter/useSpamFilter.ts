import { useState, useEffect, useCallback, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getClientSpamRules } from "@/lib/spam-guard.functions";
import type { Email, SpamRule, BayesianModel, SpamFilterConfig, FilterStats } from "./types";
import { DEFAULT_RULES, KEYWORD_RULES, computeSpamScore, updateBayesianModel } from "./engine";

export const DEFAULT_CONFIG: SpamFilterConfig = {
  threshold: 5.0,
  autoUpdateInterval: 3_600_000, // 1 ora
  enableBayesian: true,
  enableRemoteRules: true,
};
const DEFAULT_MODEL: BayesianModel = { spamWords: {}, hamWords: {}, totalSpam: 0, totalHam: 0 };
const DEFAULT_STATS: FilterStats = { totalProcessed: 0, totalSpam: 0, totalHam: 0, lastRuleUpdate: null };

type Persisted = { model: BayesianModel; stats: FilterStats; config: SpamFilterConfig; remoteRules: SpamRule[] };
const key = (uid: string) => `mailcripty.spamfilter.${uid}`;

function readLocal(uid: string): Persisted | null {
  try {
    const raw = localStorage.getItem(key(uid));
    return raw ? (JSON.parse(raw) as Persisted) : null;
  } catch {
    return null;
  }
}

/**
 * Filtro antispam autoaggiornante: regole (60%) + modello che impara dal feedback (40%).
 * Il modello è salvato per account nel database (e in cache nel browser),
 * le regole nuove arrivano dal nostro server.
 */
export function useSpamFilter(userId: string | null) {
  const fetchRules = useServerFn(getClientSpamRules);
  const [remoteRules, setRemoteRules] = useState<SpamRule[]>([]);
  const [model, setModel] = useState<BayesianModel>(DEFAULT_MODEL);
  const [stats, setStats] = useState<FilterStats>(DEFAULT_STATS);
  const [config, setConfig] = useState<SpamFilterConfig>(DEFAULT_CONFIG);
  const [loaded, setLoaded] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rules = [...DEFAULT_RULES, ...KEYWORD_RULES, ...remoteRules];

  // Caricamento: prima la cache locale (immediata), poi il database (fonte vera).
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const local = readLocal(userId);
    if (local) {
      setModel({ ...DEFAULT_MODEL, ...local.model });
      setStats({ ...DEFAULT_STATS, ...local.stats });
      setConfig({ ...DEFAULT_CONFIG, ...local.config });
      if (Array.isArray(local.remoteRules)) setRemoteRules(local.remoteRules);
    }
    supabase
      .from("spam_filter_state")
      .select("model, stats, config")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (data) {
          setModel({ ...DEFAULT_MODEL, ...(data.model as object) });
          setStats({ ...DEFAULT_STATS, ...(data.stats as object) });
          setConfig({ ...DEFAULT_CONFIG, ...(data.config as object) });
        }
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Salvataggio (cache subito, database dopo 2 secondi di calma).
  useEffect(() => {
    if (!userId || !loaded) return;
    const payload: Persisted = { model, stats, config, remoteRules };
    try {
      localStorage.setItem(key(userId), JSON.stringify(payload));
    } catch {
      /* spazio esaurito: resta il database */
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void supabase.from("spam_filter_state").upsert({
        user_id: userId,
        model: payload.model as never,
        stats: payload.stats as never,
        config: payload.config as never,
        updated_at: new Date().toISOString(),
      });
    }, 2000);
  }, [userId, loaded, model, stats, config, remoteRules]);

  const fetchRemoteRules = useCallback(async () => {
    if (!config.enableRemoteRules) return;
    setIsUpdating(true);
    setUpdateError(null);
    try {
      const res = await fetchRules();
      setRemoteRules(
        res.rules.map((r, i) => ({
          id: `srv-${i}`,
          pattern: r.is_regex ? r.pattern : r.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          field: "any" as const,
          weight: Math.max(-10, Math.min(10, r.weight / 10)), // pesi server 0-100 → scala 0-10
          description: "Regola aggiornata dal server",
          lastUpdated: res.updatedAt,
        })),
      );
      setStats((s) => ({ ...s, lastRuleUpdate: res.updatedAt }));
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : "Errore sconosciuto");
    } finally {
      setIsUpdating(false);
    }
  }, [config.enableRemoteRules, fetchRules]);

  useEffect(() => {
    if (!userId || !config.enableRemoteRules || config.autoUpdateInterval <= 0) return;
    void fetchRemoteRules();
    const id = setInterval(() => void fetchRemoteRules(), config.autoUpdateInterval);
    return () => clearInterval(id);
  }, [userId, config.enableRemoteRules, config.autoUpdateInterval, fetchRemoteRules]);

  const classifyEmail = useCallback(
    (email: Email) => {
      const r = computeSpamScore(email, rules, model, config.enableBayesian);
      return { ...email, spamScore: Math.round(r.score * 100) / 100, isSpam: r.score >= config.threshold, detail: r };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [remoteRules, model, config.enableBayesian, config.threshold],
  );

  const classifyBatch = useCallback((emails: Email[]) => emails.map(classifyEmail), [classifyEmail]);

  const reportEmail = useCallback(
    (email: Email, isSpam: boolean) => {
      if (config.enableBayesian) setModel((prev) => updateBayesianModel(prev, email, isSpam));
      setStats((s) => ({
        ...s,
        totalProcessed: s.totalProcessed + 1,
        totalSpam: s.totalSpam + (isSpam ? 1 : 0),
        totalHam: s.totalHam + (isSpam ? 0 : 1),
      }));
    },
    [config.enableBayesian],
  );

  const resetFilter = useCallback(() => {
    setModel(DEFAULT_MODEL);
    setStats(DEFAULT_STATS);
    setConfig(DEFAULT_CONFIG);
  }, []);

  return {
    rules, model, stats, config, isUpdating, updateError, loaded,
    setConfig, classifyEmail, classifyBatch, reportEmail, fetchRemoteRules, resetFilter,
  };
}
