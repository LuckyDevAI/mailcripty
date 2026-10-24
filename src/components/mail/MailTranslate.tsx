import { createContext, useContext, useState, type ReactNode } from "react";
import { Languages, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { useI18n } from "@/lib/i18n";
import { detectLang, modelFor, onModelDownload, translateText } from "@/lib/localTranslate";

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
  const canTranslate = source !== target && !!modelFor(source, target);

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = () => {
    if (!canTranslate) {
      toast.info(source === target ? `Questa email è già in ${NAMES[target] ?? "italiano"}.` : "Traduzione locale non disponibile per questa lingua.");
      return;
    }
    if (translatedText) {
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
        const result = await translateText(text, source, target, setProgress);
        onModelDownload(null);
        setTranslatedText(result);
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
        translated: !!translatedText,
        showOriginal,
        toggle,
        bodyText,
      }}
    >
      {children}
    </MailTranslateCtx.Provider>
  );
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
    <button
      type="button"
      onClick={toggle}
      disabled={busy || !visible}
      aria-label={`Traduci in ${targetName} (locale)`}
      title={`Traduci in ${targetName} (locale)`}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-primary bg-surface px-2.5 py-1 text-[15px] font-medium leading-tight text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-wait disabled:opacity-80 [&_svg]:text-primary${className ? ` ${className}` : ""}`}
    >
      {busy ? (
        <>
          <Loader2 className="size-[18px]! animate-spin" />
          {progress > 0 ? `Modello ${progress}%` : "Traduco"}
        </>
      ) : translated ? (
        <>
          <RotateCcw className="size-[18px]!" />
          {showOriginal ? "Traduzione" : "Originale"}
        </>
      ) : (
        <>
          <Languages className="size-[18px]!" />
          Traduci ({targetName})
        </>
      )}
    </button>
  );
}

/** Corpo del messaggio, con la traduzione quando è attiva. */
export function MailTranslatedBody({ className, original }: { className?: string; original?: ReactNode }) {
  const { bodyText, translated, showOriginal } = useMailTranslate();
  if (original && (!translated || showOriginal)) return <>{original}</>;
  return (
    <>
      {translated && !showOriginal && (
        <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
          <Lock className="size-3 text-primary" />
          Tradotto sul tuo dispositivo, nessun dato inviato all'esterno
        </p>
      )}
      <MailBodyText text={bodyText} {...(className ? { className } : {})} />
    </>
  );
}
