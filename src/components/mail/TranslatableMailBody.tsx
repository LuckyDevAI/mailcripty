import { useState } from "react";
import { Languages, Loader2, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { useI18n } from "@/lib/i18n";
import { detectLang, modelFor, translateText } from "@/lib/localTranslate";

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

/** Corpo dell'email con traduzione eseguita interamente sul dispositivo. */
export function TranslatableMailBody({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const { lang } = useI18n();
  const target = NAMES[lang] ? lang : "it";
  const source = detectLang(text);
  const supported = source !== target && !!modelFor(source, target);

  const [translated, setTranslated] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const run = async () => {
    if (translated) {
      setShowOriginal((v) => !v);
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const result = await translateText(text, source, target, setProgress);
      setTranslated(result);
      setShowOriginal(false);
    } catch {
      toast.error("Traduzione non riuscita", {
        description: "Il modello per questa lingua non è disponibile.",
      });
    } finally {
      setBusy(false);
    }
  };

  const body = translated && !showOriginal ? translated : text;

  return (
    <div>
      {supported && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void run()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md border border-primary bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                {progress > 0 ? `Preparazione modello ${progress}%` : "Traduzione in corso"}
              </>
            ) : translated ? (
              <>
                <RotateCcw className="size-3.5" />
                {showOriginal ? "Mostra traduzione" : "Mostra testo originale"}
              </>
            ) : (
              <>
                <Languages className="size-3.5" />
                Traduci in {NAMES[target]} (locale)
              </>
            )}
          </button>
          {translated && !showOriginal && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <Lock className="size-3 text-primary" />
              Tradotto sul tuo dispositivo, nessun dato inviato all'esterno
            </span>
          )}
        </div>
      )}
      <MailBodyText text={body} {...(className ? { className } : {})} />
    </div>
  );
}
