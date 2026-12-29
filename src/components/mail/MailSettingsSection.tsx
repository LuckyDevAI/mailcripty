import { useEffect, useState } from "react";
import { PenLine, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";
import { useMailSettings } from "@/hooks/useMailSettings";
import { ReadingPaneChooser } from "@/components/mail/ReadingPaneChooser";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { SpamFilterPanel } from "@/spam-filter/SpamFilterPanel";
import { useSpamFilter } from "@/spam-filter/useSpamFilter";
import { localSpamThreshold, normalizeSpamMode, spamModeFromSwitch, type SpamMode } from "@/spam-filter/mode";

const SPAM_AI_TEXT = {
  it: {
    label: "Controllo aggiuntivo con AI",
    body: "Spento finché non lo attivi. Se lo attivi, mittente, oggetto e testo delle email esterne che il filtro interno non riconosce già come spam, e il testo di quelle che segnali come spam, vengono inviati ai modelli di OpenAI e Google tramite Lovable. Delle email classificate come spam conserviamo un estratto per riconoscerne di simili. Le email cifrate tra account MailCripty non vengono mai inviate. Negli alias condivisi serve il consenso di tutti i partecipanti. Puoi spegnerlo quando vuoi. Premi «Salva impostazioni» per confermare.",
    link: "Informativa sulla privacy",
  },
  en: {
    label: "Additional AI check",
    body: "Off until you turn it on. When on, the sender, subject and text of external emails that the internal filter has not already recognised as spam, and the text of those you report as spam, are sent to OpenAI and Google models through Lovable. We keep an excerpt of emails classified as spam to recognise similar ones. Encrypted emails between MailCripty accounts are never sent. Shared aliases need the consent of every participant. You can turn it off at any time. Press “Salva impostazioni” (Save settings) to confirm.",
    link: "Privacy policy",
  },
};

function toList(text: string) {
  return Array.from(
    new Set(
      text
        .split(/[\s,;\n]+/)
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
}

type SectionProps = { userId: string | null; bare?: boolean | undefined };

function Shell({
  bare,
  icon,
  title,
  description,
  children,
}: {
  bare?: boolean | undefined;
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const body = (
    <>
      {!bare && (
        <>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            {icon} {title}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        </>
      )}
      {children}
    </>
  );
  if (bare) return <div>{body}</div>;
  return <section className="panel p-6">{body}</section>;
}

/** Scelta del riquadro di lettura (destra / in basso / espandi). */
export function ReadingPaneSection({ userId, bare }: SectionProps) {
  const { settings, save } = useMailSettings(userId);
  return (
    <Shell
      bare={bare}
      icon={<PenLine className="size-4 text-primary" />}
      title="Riquadro di lettura"
      description="Scegli dove aprire il messaggio selezionato. La scelta viene salvata subito."
    >
      <div className="mt-3">
        <ReadingPaneChooser
          value={settings.reading_pane}
          onChange={(next) => {
            void save({ reading_pane: next }).then(({ error }) =>
              error
                ? toast.error("Impostazione non salvata", { description: error })
                : toast.success("Riquadro di lettura aggiornato"),
            );
          }}
        />
      </div>
    </Shell>
  );
}

/** Firma personale aggiunta in fondo ai messaggi prima della cifratura. */
export function SignatureSection({ userId, bare }: SectionProps) {
  const { settings, loading, save } = useMailSettings(userId);
  const [signature, setSignature] = useState("");
  const [signatureEnabled, setSignatureEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    setSignature(settings.signature);
    setSignatureEnabled(settings.signature_enabled);
  }, [loading, settings]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await save({ signature, signature_enabled: signatureEnabled });
    setSaving(false);
    if (error) toast.error("Firma non salvata", { description: error });
    else toast.success("Firma salvata");
  };

  return (
    <Shell
      bare={bare}
      icon={<PenLine className="size-4 text-primary" />}
      title="Firma personale"
      description="La firma viene aggiunta in fondo ai messaggi prima della cifratura: il server non la legge mai."
    >
      <div className="mt-4 space-y-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={signatureEnabled}
            onChange={(e) => setSignatureEnabled(e.target.checked)}
            className="size-4 accent-[hsl(var(--primary))]"
          />
          Attiva firma personale
        </label>
        <Textarea
          rows={5}
          value={signature}
          placeholder={"Mario Rossi\nMailCripty · comunicazioni cifrate"}
          onChange={(e) => setSignature(e.target.value)}
        />
        {signature.trim() && (
          <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
            <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
              Anteprima — i link saranno cliccabili nel messaggio
            </p>
            <MailBodyText text={signature} className="text-sm" />
          </div>
        )}
        <Button disabled={saving || loading} onClick={() => void handleSave()}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <PenLine className="size-4" />}
          Salva firma
        </Button>

      </div>
    </Shell>
  );
}

/** Risposta automatica (fuori sede), inviata al massimo una volta al giorno per mittente. */
export function AutoreplySection({ userId, bare }: SectionProps) {
  const { settings, loading, save } = useMailSettings(userId);
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoSubject, setAutoSubject] = useState("Risposta automatica");
  const [autoBody, setAutoBody] = useState("");
  const [autoFrom, setAutoFrom] = useState("");
  const [autoTo, setAutoTo] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    setAutoEnabled(settings.autoreply_enabled);
    setAutoSubject(settings.autoreply_subject);
    setAutoBody(settings.autoreply_body);
    setAutoFrom(settings.autoreply_from ? settings.autoreply_from.slice(0, 16) : "");
    setAutoTo(settings.autoreply_to ? settings.autoreply_to.slice(0, 16) : "");
  }, [loading, settings]);

  const handleSave = async () => {
    if (autoEnabled && !autoBody.trim()) {
      toast.error("Scrivi il testo della risposta automatica");
      return;
    }
    setSaving(true);
    const { error } = await save({
      autoreply_enabled: autoEnabled,
      autoreply_subject: autoSubject.trim() || "Risposta automatica",
      autoreply_body: autoBody,
      autoreply_from: autoFrom ? new Date(autoFrom).toISOString() : null,
      autoreply_to: autoTo ? new Date(autoTo).toISOString() : null,
    });
    setSaving(false);
    if (error) toast.error("Risposta automatica non salvata", { description: error });
    else toast.success("Risposta automatica salvata");
  };

  return (
    <Shell
      bare={bare}
      icon={<PenLine className="size-4 text-primary" />}
      title="Risposta automatica"
      description="Viene inviata al massimo una volta al giorno per ogni mittente e viaggia sempre in chiaro."
    >
      <div className="mt-4 space-y-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={autoEnabled}
            onChange={(e) => setAutoEnabled(e.target.checked)}
            className="size-4 accent-[hsl(var(--primary))]"
          />
          Attiva risposta automatica (fuori sede)
        </label>
        <div className="flex items-center gap-1.5">
          <Label htmlFor="auto-subject" className="shrink-0">Oggetto</Label>
          <Input
            id="auto-subject"
            value={autoSubject}
            onChange={(e) => setAutoSubject(e.target.value)}
            className="flex-1"
          />
        </div>
        <Textarea
          rows={4}
          value={autoBody}
          placeholder="Sono fuori sede fino al 30 settembre, risponderò al rientro."
          onChange={(e) => setAutoBody(e.target.value)}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="auto-from" className="text-xs">
              Dal (opzionale)
            </Label>
            <Input
              id="auto-from"
              type="datetime-local"
              value={autoFrom}
              onChange={(e) => setAutoFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="auto-to" className="text-xs">
              Al (opzionale)
            </Label>
            <Input
              id="auto-to"
              type="datetime-local"
              value={autoTo}
              onChange={(e) => setAutoTo(e.target.value)}
            />
          </div>
        </div>
        <Button disabled={saving || loading} onClick={() => void handleSave()}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <PenLine className="size-4" />}
          Salva risposta automatica
        </Button>
      </div>
    </Shell>
  );
}

/** Impostazioni e strumenti antispam riuniti, con due sole modalità. */
export function SpamFilterSection({ userId, bare, showLearningTools = false }: SectionProps & { showLearningTools?: boolean }) {
  const { settings, loading, save } = useMailSettings(userId);
  const filter = useSpamFilter(userId);
  const { lang } = useI18n();
  const aiText = lang === "it" ? SPAM_AI_TEXT.it : SPAM_AI_TEXT.en;
  const [spamAi, setSpamAi] = useState(false);
  const [spamEnabled, setSpamEnabled] = useState(true);
  const [spamSeverity, setSpamSeverity] = useState<SpamMode>("normal");
  const [blocklist, setBlocklist] = useState("");
  const [safelist, setSafelist] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    setSpamEnabled(settings.spam_filter_enabled);
    setSpamSeverity(normalizeSpamMode(settings.spam_severity));
    setSpamAi(settings.spam_ai_consent_at !== null);
    setBlocklist((settings.spam_blocklist ?? []).join("\n"));
    setSafelist((settings.spam_safelist ?? []).join("\n"));
  }, [loading, settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await save({
        spam_filter_enabled: spamEnabled,
        spam_severity: spamSeverity,
        spam_ai_consent_at: spamAi ? (settings.spam_ai_consent_at ?? new Date().toISOString()) : null,
        spam_blocklist: toList(blocklist),
        spam_safelist: toList(safelist),
      });
      if (error) {
        toast.error("Impostazioni non salvate", { description: error });
        return;
      }
      filter.setConfig((config) => ({ ...config, threshold: localSpamThreshold(spamSeverity) }));
      toast.success("Filtro antispam salvato");
    } catch {
      toast.error("Impostazioni non salvate. Riprova.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Shell
      bare={bare}
      icon={<ShieldAlert className="size-4 text-primary" />}
      title="Filtro antispam"
      description="I messaggi tra account MailCripty restano cifrati."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Switch id="spam-enabled" checked={spamEnabled} disabled={loading || saving} onCheckedChange={setSpamEnabled} />
            <Label htmlFor="spam-enabled">Attiva il filtro antispam</Label>
          </div>
          <div className="flex items-center gap-3" role="group" aria-label="Sensibilità">
            <span className="text-sm font-medium">Sensibilità</span>
            <span className={`text-sm ${spamSeverity === "normal" ? "font-semibold text-foreground" : "text-muted-foreground"}`}>Normale</span>
            <Switch
              id="spam-strong"
              aria-label="Modalità Forte"
              checked={spamSeverity === "strict"}
              disabled={loading || saving || !spamEnabled}
              onCheckedChange={(strong) => setSpamSeverity(spamModeFromSwitch(strong))}
            />
            <Label htmlFor="spam-strong" className={spamSeverity === "strict" ? "font-semibold text-foreground" : "text-muted-foreground"}>Forte</Label>
          </div>
        </div>
        <div className="flex items-start gap-3 border-b border-border pb-4">
          <Switch
            id="spam-ai"
            className="shrink-0"
            aria-describedby="spam-ai-info"
            checked={spamAi}
            disabled={loading || saving || !spamEnabled}
            onCheckedChange={setSpamAi}
          />
          <div className="min-w-0 space-y-1">
            <Label htmlFor="spam-ai">{aiText.label}</Label>
            <p id="spam-ai-info" className="text-xs leading-relaxed text-muted-foreground">
              {aiText.body}{" "}
              <Link to="/privacy" className="underline">{aiText.link}</Link>
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="spam-block" className="text-xs">
              Mittenti o domini bloccati
            </Label>
            <Textarea
              id="spam-block"
              rows={4}
              value={blocklist}
              disabled={loading || saving}
              placeholder={"spam@esempio.com\npromo.xyz"}
              onChange={(e) => setBlocklist(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="spam-safe" className="text-xs">
              Lista sicura (mai spam)
            </Label>
            <Textarea
              id="spam-safe"
              rows={4}
              value={safelist}
              disabled={loading || saving}
              placeholder={"banca.it\namico@esempio.com"}
              onChange={(e) => setSafelist(e.target.value)}
            />
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        I contatti in rubrica e i tuoi alias sono sempre considerati sicuri. Lo spam viene eliminato
        automaticamente dopo 30 giorni.
      </p>
      <Button className="mt-4" disabled={saving || loading} onClick={() => void handleSave()}>
        {saving ? <Loader2 className="size-4 animate-spin" /> : <PenLine className="size-4" />}
        Salva impostazioni
      </Button>
      {showLearningTools && (
        <SpamFilterPanel filter={filter} mode={spamSeverity} disabled={loading || saving || !spamEnabled} />
      )}
    </Shell>
  );
}

const TRASH_OPTIONS = [
  { days: 30, label: "1 mese" },
  { days: 90, label: "3 mesi" },
  { days: 180, label: "6 mesi" },
  { days: 365, label: "1 anno" },
] as const;

/** Svuotamento automatico del cestino dopo il periodo scelto. */
export function TrashRetentionSection({ userId, bare }: SectionProps) {
  const { settings, loading, save } = useMailSettings(userId);
  return (
    <Shell
      bare={bare}
      icon={<PenLine className="size-4 text-primary" />}
      title="Cestino"
      description="I messaggi nel cestino vengono cancellati definitivamente dopo il periodo scelto."
    >
      <p className="text-sm text-muted-foreground">
        Cancella definitivamente i messaggi nel cestino dopo:
      </p>
      <div className="mt-2 flex gap-1 rounded-lg border border-border bg-surface-raised p-1">
        {TRASH_OPTIONS.map((o) => (
          <button
            key={o.days}
            type="button"
            disabled={loading}
            onClick={() =>
              void save({ trash_retention_days: o.days }).then(({ error }) =>
                error
                  ? toast.error("Impostazione non salvata", { description: error })
                  : toast.success(`Cestino: cancellazione dopo ${o.label}`),
              )
            }
            className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
              settings.trash_retention_days === o.days
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </Shell>
  );
}
