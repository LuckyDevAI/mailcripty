import { ensureLocale } from "@/lib/i18n/locales";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, RotateCcw, Save, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  LANGUAGES,
  TRANSLATION_KEYS,
  baseTranslation,
  fetchTranslationOverrides,
  setTranslationOverrides,
  type LangCode,
} from "@/lib/i18n";

type OverrideMap = Record<string, string>;

/** Editor delle traduzioni: consente di sovrascrivere qualsiasi testo senza toccare il codice. */
export function TranslationsSection() {
  const [lang, setLang] = useState<LangCode>("it");
  const [overrides, setOverrides] = useState<OverrideMap>({});
  const [drafts, setDrafts] = useState<OverrideMap>({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (code: LangCode) => {
    setLoading(true);
    await ensureLocale(code);
    const { data, error } = await supabase
      .from("translation_overrides")
      .select("key, value")
      .eq("lang", code);
    if (error) toast.error("Caricamento traduzioni non riuscito", { description: error.message });
    const map: OverrideMap = {};
    for (const row of data ?? []) map[row.key] = row.value;
    setOverrides(map);
    setDrafts(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(lang);
  }, [lang, load]);

  const keys = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TRANSLATION_KEYS;
    return TRANSLATION_KEYS.filter(
      (k) =>
        k.toLowerCase().includes(q) ||
        baseTranslation(lang, k).toLowerCase().includes(q) ||
        (overrides[k] ?? "").toLowerCase().includes(q),
    );
  }, [query, lang, overrides]);

  const customCount = Object.keys(overrides).length;

  const refreshRuntime = async () => {
    setTranslationOverrides(await fetchTranslationOverrides());
  };

  const save = async (key: string) => {
    const value = (drafts[key] ?? "").trim();
    setBusy(key);
    if (!value) {
      const { error } = await supabase
        .from("translation_overrides")
        .delete()
        .eq("lang", lang)
        .eq("key", key);
      setBusy(null);
      if (error) {
        toast.error("Ripristino non riuscito", { description: error.message });
        return;
      }
      toast.success("Testo ripristinato al valore di default");
    } else {
      const { data: sess } = await supabase.auth.getSession();
      const { error } = await supabase.from("translation_overrides").upsert(
        {
          lang,
          key,
          value,
          updated_at: new Date().toISOString(),
          updated_by: sess.session?.user.id ?? null,
        },
        { onConflict: "lang,key" },
      );
      setBusy(null);
      if (error) {
        toast.error("Salvataggio non riuscito", { description: error.message });
        return;
      }
      toast.success("Traduzione salvata");
    }
    await load(lang);
    await refreshRuntime();
  };

  const reset = async (key: string) => {
    setDrafts((prev) => ({ ...prev, [key]: "" }));
    await save(key);
  };

  return (
    <div className="mt-8 panel p-5">
      <h2 className="text-lg font-semibold">Traduzioni</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Modifica i testi dell'interfaccia in ogni lingua senza toccare il codice. Un campo vuoto
        usa il testo di default. Le variabili tra graffe (es. {"{address}"}) vanno mantenute.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {LANGUAGES.map((l) => (
          <Button
            key={l.code}
            size="sm"
            variant={l.code === lang ? "default" : "secondary"}
            onClick={() => setLang(l.code)}
          >
            <span className="mr-1">{l.flag}</span>
            {l.label}
          </Button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cerca chiave o testo…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {customCount} testi personalizzati · {keys.length} chiavi
        </p>
      </div>

      {loading ? (
        <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carico le traduzioni…
        </p>
      ) : (
        <div className="mt-5 max-h-[560px] space-y-4 overflow-y-auto pr-1">
          {keys.map((key) => {
            const base = baseTranslation(lang, key);
            const current = drafts[key] ?? "";
            const dirty = current !== (overrides[key] ?? "");
            return (
              <div key={key} className="rounded-lg border border-border/60 bg-surface-raised p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-[11px] text-primary">{key}</code>
                  {overrides[key] ? (
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      personalizzato
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{base}</p>
                <Textarea
                  value={current}
                  placeholder={base}
                  rows={2}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="mt-2 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={!dirty || busy === key}
                    onClick={() => void save(key)}
                  >
                    <Save className="mr-1 size-3.5" /> Salva
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!overrides[key] || busy === key}
                    onClick={() => void reset(key)}
                  >
                    <RotateCcw className="mr-1 size-3.5" /> Ripristina
                  </Button>
                </div>
              </div>
            );
          })}
          {keys.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Nessuna chiave trovata.</p>
          )}
        </div>
      )}
    </div>
  );
}
