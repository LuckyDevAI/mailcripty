import { createContext, useContext, useState, type ReactNode } from "react";
import { Languages, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { detectLang, onModelDownload, translateSegments, translateText, translationSteps } from "@/lib/localTranslate";
import { translateMailHtml } from "@/lib/mail-html-translate";

const NAMES: Record<string, string> = {
  it: "italiano",
  en: "inglese",
  es: "spagnolo",
  fr: "francese",
  de: "tedesco",
  pt: "portoghese",
  ru: "russo",
  zh: "cinese",
};

type Ctx = {
  visible: boolean;
  canTranslate: boolean;
  targetName: string;
  busy: boolean;
  progress: number;
  translated: boolean;
  showOriginal: boolean;
  toggle: () => void;
  bodyText: string;
  /** HTML tradotto da mostrare al posto dell'originale, ancora da sanificare. */
  translatedHtml: string | null;
  /** Il lettore HTML dichiara qui il documento mostrato (null in vista «Solo testo»). */
  setSourceHtml: (html: string | null) => void;
};

const MailTranslateCtx = createContext<Ctx | null>(null);

/**
 * Traduzione eseguita interamente sul dispositivo.
 * Il provider tiene lo stato, il pulsante vive nella barra azioni in alto,
 * il corpo tradotto dove prima c'era il testo del messaggio.
 */
export function MailTranslateProvider({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const target = NAMES[lang] ? lang : "it";
  const source = detectLang(text);
  const visible = text.trim().length > 0;
  const canTranslate = source !== target && !!translationSteps(source, target);

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [sourceHtml, setSourceHtml] = useState<string | null>(null);
  const [htmlResult, setHtmlResult] = useState<{ source: string; html: string } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  // La traduzione vale solo per il documento da cui è stata ricavata.
  const htmlTranslation = htmlResult && htmlResult.source === sourceHtml ? htmlResult.html : null;
  const translated = sourceHtml ? !!htmlTranslation : !!translatedText;
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = () => {
    if (!canTranslate) {
      toast.info(source === target ? `Questa email è già in ${NAMES[target] ?? "italiano"}.` : "Traduzione locale non disponibile per questa lingua.");
      return;
    }
    if (translated) {
      setShowOriginal((v) => !v);
      return;
    }
    setBusy(true);
    setProgress(0);
    // Chiede al browser di non eliminare mai la cache del modello.
    void navigator.storage?.persist?.();
    const toastId = toast.loading("Traduzione in corso sul tuo dispositivo…");
    onModelDownload(() =>
      toast.loading("Primo download del modello di traduzione…", {
        id: toastId,
        description: "Avviene una sola volta, poi resta salvato sul dispositivo.",
      }),
    );
    void (async () => {
      try {
        if (sourceHtml) {
          // Vista HTML: si traducono solo i testi visibili, la grafica resta quella originale.
          const html = await translateMailHtml(sourceHtml, (segments) =>
            translateSegments(segments, source, target, setProgress),
          );
          setHtmlResult({ source: sourceHtml, html });
        } else {
          setTranslatedText(await translateText(text, source, target, setProgress));
        }
        onModelDownload(null);
        setShowOriginal(false);
        toast.success("Email tradotta", { id: toastId, description: undefined });
      } catch (err) {
        console.error("[traduttore]", err);
        toast.error("Traduzione non riuscita", {
          id: toastId,
          description: "Controlla la connessione per il primo download del modello e riprova.",
        });
      } finally {
        setBusy(false);
      }
    })();
  };

  const bodyText = translatedText && !showOriginal ? translatedText : text;

  return (
    <MailTranslateCtx.Provider
      value={{
        visible,
        canTranslate,
        targetName: NAMES[target] ?? "italiano",
        busy,
        progress,
        translated,
        showOriginal,
        toggle,
        bodyText,
        translatedHtml: htmlTranslation && !showOriginal ? htmlTranslation : null,
        setSourceHtml,
      }}
    >
      {children}
    </MailTranslateCtx.Provider>
  );
}

/** Per i componenti usabili anche fuori dal provider (es. il lettore HTML). */
export function useOptionalMailTranslate(): Ctx | null {
  return useContext(MailTranslateCtx);
}

function useMailTranslate() {
  const ctx = useContext(MailTranslateCtx);
  if (!ctx) throw new Error("MailTranslate deve essere usato dentro MailTranslateProvider");
  return ctx;
}

/** Pulsante da mettere nella barra azioni, a destra di "Posticipa". */
export function MailTranslateButton({ className }: { className?: string }) {
  const { visible, targetName, busy, progress, translated, showOriginal, toggle } =
    useMailTranslate();

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={toggle}
      disabled={busy || !visible}
      aria-label={`Traduci in ${targetName} (locale)`}
      title={`Traduci in ${targetName} (locale)`}
      className={`shrink-0 gap-1.5 border-primary bg-surface px-2 text-xs disabled:cursor-wait disabled:opacity-80 [&_svg]:size-3.5 [&_svg]:text-primary${className ? ` ${className}` : ""}`}
    >
      {busy ? (
        <>
          <Loader2 className="animate-spin" />
          {progress > 0 ? `Modello ${progress}%` : "Traduco"}
        </>
      ) : translated ? (
        <>
          <RotateCcw />
          {showOriginal ? "Traduzione" : "Originale"}
        </>
      ) : (
        <>
          <Languages />
          Traduci ({targetName})
        </>
      )}
    </Button>
  );
}

/** Corpo del messaggio, con la traduzione quando è attiva. */
export function MailTranslatedBody({ className, original }: { className?: string; original?: ReactNode }) {
  const { bodyText, translated, showOriginal } = useMailTranslate();
  const note = translated && !showOriginal && (
    <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
      <Lock className="size-3 text-primary" />
      Tradotto sul tuo dispositivo, nessun dato inviato all'esterno
    </p>
  );
  // Il lettore HTML mostra da sé la traduzione, conservando formato e vista «Solo testo».
  if (original) return <>{note}{original}</>;
  return (
    <>
      {note}
      <MailBodyText text={bodyText} {...(className ? { className } : {})} />
    </>
  );
}
