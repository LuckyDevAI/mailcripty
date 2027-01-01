import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Languages, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { detectLang, onModelDownload, translateSegments, translateText, translationSteps } from "@/lib/localTranslate";
import { translateMailHtml } from "@/lib/mail-html-translate";
import { mailOcrCopy } from '@/lib/mail-ocr-copy';
import type { OcrImage, OcrResult } from '@/lib/mail-ocr-policy';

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
  imageEnabled: boolean;
  setImageEnabled: (enabled: boolean) => void;
  setImageSource: (source: (() => Promise<OcrImage[]>) | null) => void;
  imageResults: OcrResult[] | null;
  imageError: boolean;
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
  const canTranslate = source !== target && !!translationSteps(source, target);

  const [imageEnabled, setImageEnabledState] = useState(false);
  const [imageResults, setImageResults] = useState<OcrResult[] | null>(null);
  const [imageError, setImageError] = useState(false);
  const imageSource = useRef<(() => Promise<OcrImage[]>) | null>(null);
  const run = useRef<AbortController | null>(null);
  const setImageSource = useCallback((value: (() => Promise<OcrImage[]>) | null) => {
    imageSource.current = value;
    run.current?.abort();
    setImageResults(null);
  }, []);
  const visible = text.trim().length > 0 || imageEnabled;

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [sourceHtml, setSourceHtml] = useState<string | null>(null);
  const [htmlResult, setHtmlResult] = useState<{ source: string; html: string } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  // La traduzione vale solo per il documento da cui è stata ricavata.
  const htmlTranslation = htmlResult && htmlResult.source === sourceHtml ? htmlResult.html : null;
  const textTranslated = sourceHtml ? !!htmlTranslation : !!translatedText;
  const translated = imageEnabled ? imageResults !== null && (!canTranslate || textTranslated) : textTranslated;
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const setImageEnabled = (enabled: boolean) => {
    run.current?.abort();
    setBusy(false);
    setImageEnabledState(enabled);
    setImageResults(null);
    setImageError(false);
    setShowOriginal(false);
  };
  useEffect(() => {
    run.current?.abort();
    setImageEnabledState(false);
    setImageResults(null);
    setImageError(false);
    setTranslatedText(null);
    setHtmlResult(null);
    setBusy(false);
    setShowOriginal(false);
    return () => { run.current?.abort(); };
  }, [text]);

  const toggle = () => {
    if (busy) return;
    if (!canTranslate && !imageEnabled) {
      toast.info(source === target ? `Questa email è già in ${NAMES[target] ?? "italiano"}.` : "Traduzione locale non disponibile per questa lingua.");
      return;
    }
    if (translated) {
      setShowOriginal((v) => !v);
      return;
    }
    setBusy(true);
    setProgress(0);
    const controller = new AbortController();
    run.current?.abort();
    run.current = controller;
    const isCurrent = () => run.current === controller && !controller.signal.aborted;
    const currentProgress = (value: number) => { if (isCurrent()) setProgress(value); };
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
        if (canTranslate && sourceHtml) {
          // Vista HTML: si traducono solo i testi visibili, la grafica resta quella originale.
          const html = await translateMailHtml(sourceHtml, (segments) =>
            translateSegments(segments, source, target, currentProgress),
          );
          if (!isCurrent()) return;
          setHtmlResult({ source: sourceHtml, html });
        } else if (canTranslate) {
          const result = await translateText(text, source, target, currentProgress);
          if (!isCurrent()) return;
          setTranslatedText(result);
        }
        if (imageEnabled) {
          toast.loading(mailOcrCopy(lang).reading, { id: toastId });
          const images = await imageSource.current?.() ?? [];
          if (!isCurrent()) return;
          const { translateImageText } = await import('@/lib/mail-ocr');
          const results = await translateImageText(images, source, target, controller.signal, currentProgress);
          if (!isCurrent()) return;
          setImageResults(results);
          setImageError(false);
        }
        onModelDownload(null);
        setShowOriginal(false);
        toast.success("Email tradotta", { id: toastId, description: undefined });
      } catch (err) {
        if (!isCurrent()) return;
        if (imageEnabled) setImageError(true);
        toast.error("Traduzione non riuscita", {
          id: toastId,
          description: "Controlla la connessione per il primo download del modello e riprova.",
        });
      } finally {
        onModelDownload(null);
        if (run.current === controller) setBusy(false);
        if (!isCurrent()) toast.dismiss(toastId);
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
        imageEnabled, setImageEnabled, setImageSource, imageResults, imageError,
      }}
    >
      {children}
    </MailTranslateCtx.Provider>
  );
}

/** Text only: OCR/model output is never inserted into the email's markup. */
export function MailImageTranslation() {
  const context = useOptionalMailTranslate();
  const { lang } = useI18n();
  const copy = mailOcrCopy(lang);
  if (!context?.imageEnabled || context.showOriginal) return null;
  const { imageResults, imageError } = context;
  if (imageError) return <p role="status" className="mt-3 text-xs text-muted-foreground">{copy.error}</p>;
  if (!imageResults) return null;
  return <section aria-label={copy.heading} className="mt-3 space-y-3 rounded-md border border-border p-3">
    <h3 className="text-sm font-medium">{copy.heading}</h3>
    <p className="text-xs text-muted-foreground">{copy.note}</p>
    {!imageResults.length && <p className="text-xs">{copy.none}</p>}
    {imageResults.map((result, index) => <div key={index} className="min-w-0 space-y-1">
      <h4 className="break-all text-xs font-medium">{result.name}</h4>
      {result.status === 'ok' ? <p className="whitespace-pre-wrap break-words text-sm">{result.translation}</p> : <p className="text-xs text-muted-foreground">{copy[result.status]}</p>}
      {result.text && <details><summary className="cursor-pointer text-xs text-muted-foreground">{copy.original}</summary><p className="whitespace-pre-wrap break-words text-sm">{result.text}</p></details>}
    </div>)}
  </section>;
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
