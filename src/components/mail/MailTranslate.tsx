import { createContext, useContext, useState, type ReactNode } from "react";
import { Languages, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { useI18n } from "@/lib/i18n";
import { useServerFn } from "@tanstack/react-start";
import { translateMail } from "@/lib/translate.functions";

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
 * Traduzione dell'email eseguita lato server con IA.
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
  const visible = text.trim().length > 0;
  const canTranslate = visible;
  const translateFn = useServerFn(translateMail);

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const progress = 0;

  const toggle = () => {
    if (translatedText) {
      setShowOriginal((v) => !v);
      return;
    }
    setBusy(true);
    const toastId = toast.loading("Traduzione in corso…");
    void (async () => {
      try {
        const r = await translateFn({ data: { text: text.slice(0, 60000), target } });
        if (!r.ok) throw new Error(r.error);
        setTranslatedText(r.text);
        setShowOriginal(false);
        toast.success("Email tradotta", { id: toastId });
      } catch (err) {
        console.error("[traduttore]", err);
        toast.error(err instanceof Error ? err.message : "Traduzione non riuscita", { id: toastId });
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
      aria-label={`Traduci in ${targetName}`}
      title={`Traduci in ${targetName}`}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-primary bg-surface px-1.5 py-0.5 text-[10px] font-medium leading-tight text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-wait disabled:opacity-80 [&_svg]:text-primary${className ? ` ${className}` : ""}`}
    >
      {busy ? (
        <>
          <Loader2 className="size-3! animate-spin" />
          Traduco
        </>
      ) : translated ? (
        <>
          <RotateCcw className="size-3!" />
          {showOriginal ? "Traduzione" : "Originale"}
        </>
      ) : (
        <>
          <Languages className="size-3!" />
          Traduci ({targetName})
        </>
      )}
    </button>
  );
}

/** Corpo del messaggio, con la traduzione quando è attiva. */
export function MailTranslatedBody({ className }: { className?: string }) {
  const { bodyText, translated, showOriginal } = useMailTranslate();
  return (
    <>
      {translated && !showOriginal && (
        <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
          <Lock className="size-3 text-primary" />
          Traduzione automatica IA
        </p>
      )}
      <MailBodyText text={bodyText} {...(className ? { className } : {})} />
    </>
  );
}
