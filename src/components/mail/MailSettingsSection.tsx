import { useEffect, useState } from "react";
import { PenLine, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMailSettings } from "@/hooks/useMailSettings";
import { ReadingPaneChooser } from "@/components/mail/ReadingPaneChooser";
import { MailBodyText } from "@/components/mail/MailBodyText";


const SEVERITIES = [
  { value: "permissive", label: "Permissivo" },
  { value: "normal", label: "Normale" },
  { value: "strict", label: "Severo" },
] as const;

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
        <div className="space-y-2">
          <Label htmlFor="auto-subject" className="font-mono text-xs uppercase tracking-[0.16em] text-primary">OGGETTO:</Label>
          <Input
            id="auto-subject"
            value={autoSubject}
            onChange={(e) => setAutoSubject(e.target.value)}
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

/** Filtro antispam A.I. con severità, blocklist e lista sicura. */
export function SpamFilterSection({ userId, bare }: SectionProps) {
  const { settings, loading, save } = useMailSettings(userId);
  const [spamEnabled, setSpamEnabled] = useState(true);
  const [spamSeverity, setSpamSeverity] =
    useState<(typeof SEVERITIES)[number]["value"]>("normal");
  const [blocklist, setBlocklist] = useState("");
  const [safelist, setSafelist] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    setSpamEnabled(settings.spam_filter_enabled);
    setSpamSeverity(settings.spam_severity);
    setBlocklist((settings.spam_blocklist ?? []).join("\n"));
    setSafelist((settings.spam_safelist ?? []).join("\n"));
  }, [loading, settings]);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await save({
      spam_filter_enabled: spamEnabled,
      spam_severity: spamSeverity,
      spam_blocklist: toList(blocklist),
      spam_safelist: toList(safelist),
    });
    setSaving(false);
    if (error) toast.error("Impostazioni non salvate", { description: error });
    else toast.success("Filtro antispam salvato");
  };

  return (
    <Shell
      bare={bare}
      icon={<ShieldAlert className="size-4 text-primary" />}
      title="Filtro antispam A.I. autoaggiornante"
      description="Analizza solo la posta esterna in chiaro: i messaggi tra account MailCripty restano cifrati e vengono valutati unicamente in base alla reputazione del mittente. Ogni segnalazione migliora il filtro automaticamente."
    >
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={spamEnabled}
              onChange={(e) => setSpamEnabled(e.target.checked)}
              className="size-4 accent-[hsl(var(--primary))]"
            />
            Attiva il filtro antispam
          </label>
          <div className="space-y-1">
            <Label className="text-xs">Severità</Label>
            <div className="flex gap-1 rounded-lg border border-border bg-surface-raised p-1">
              {SEVERITIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setSpamSeverity(s.value)}
                  className={`flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    spamSeverity === s.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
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
