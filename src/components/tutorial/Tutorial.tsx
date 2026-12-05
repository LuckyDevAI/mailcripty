import { useCallback, useEffect, useState, type ComponentType } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { tutorialText } from "@/lib/i18n-tutorial";
import { TUTORIAL_DONE_KEY, TUTORIAL_LATER_KEY, TUTORIAL_OPEN_EVENT, TUTORIAL_PAGE_COUNT, tutorialAutoOpen, tutorialStep } from "@/lib/tutorial";
import { AddressesSticker, ChatSticker, EncryptionSticker, KeysSticker, SecureLinkSticker, SettingsSticker } from "@/components/tutorial/TutorialStickers";

const STICKERS: readonly ComponentType<{ label: string }>[] = [EncryptionSticker, KeysSticker, AddressesSticker, SecureLinkSticker, ChatSticker, SettingsSticker];

/** Le sei pagine illustrate: usate sia nella finestra dei primi avvii sia nella pagina /tutorial. */
export function TutorialDeck({ onSkip, onLater, onFinish, onNavigate }: {
  onSkip?: () => void;
  onLater?: () => void;
  onFinish?: () => void;
  onNavigate?: () => void;
}) {
  const { lang } = useI18n();
  const copy = tutorialText(lang);
  const [index, setIndex] = useState(0);
  const page = copy.pages[index] ?? copy.pages[0];
  const Sticker = STICKERS[index] ?? EncryptionSticker;
  const last = index === TUTORIAL_PAGE_COUNT - 1;
  const go = useCallback((move: "next" | "prev" | number) => setIndex((current) => tutorialStep(current, move)), []);

  return (
    <div
      className="flex min-w-0 flex-col gap-4"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go("next");
        if (event.key === "ArrowLeft") go("prev");
      }}
    >
      <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-6">
        <div key={index} className="mx-auto aspect-[3/2] w-full max-w-xs motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 sm:max-w-none">
          <Sticker label={page.title} />
        </div>
        <div className="min-w-0" aria-live="polite">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            {copy.pageOf(index + 1, TUTORIAL_PAGE_COUNT)} · {page.eyebrow}
          </p>
          <h3 className="mt-1.5 text-lg font-semibold leading-snug text-foreground sm:text-xl">{page.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{page.text}</p>
          <ul className="mt-3 space-y-1.5 text-sm text-foreground">
            {page.points.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0">{point}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 inline-flex max-w-full rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {page.badge}
          </p>
          {last ? (
            <div className="mt-3">
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard" onClick={onNavigate}><Settings /> {copy.openSettings}</Link>
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex justify-center gap-2" role="group" aria-label={copy.heading}>
        {copy.pages.map((item, i) => (
          <button
            key={item.title}
            type="button"
            onClick={() => go(i)}
            aria-label={copy.goTo(i + 1)}
            aria-current={i === index ? "step" : undefined}
            className={`h-2.5 rounded-full transition-all ${i === index ? "w-7 bg-primary" : "w-2.5 bg-muted-foreground/40 hover:bg-muted-foreground/70"}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <div className="flex flex-wrap gap-2">
          {onSkip ? <Button variant="ghost" size="sm" onClick={onSkip}>{copy.skip}</Button> : null}
          {onLater ? <Button variant="ghost" size="sm" onClick={onLater}>{copy.later}</Button> : null}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={index === 0} onClick={() => go("prev")}>
            <ArrowLeft /> {copy.prev}
          </Button>
          {last && onFinish ? (
            <Button variant="gold" size="sm" onClick={onFinish}>{copy.finish} <Check /></Button>
          ) : (
            <Button variant="gold" size="sm" disabled={last} onClick={() => go("next")}>
              {copy.next} <ArrowRight />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function read(storage: "local" | "session", key: string): string | null {
  try { return (storage === "local" ? localStorage : sessionStorage).getItem(key); } catch { return null; }
}

/** Finestra dei primi avvii: compare da sola dopo l'accesso finché non si sceglie «Salta» o si arriva alla fine. */
export function TutorialDialog({ signedIn, accountReady, authenticatedPage, editionPending }: {
  signedIn: boolean;
  accountReady: boolean;
  authenticatedPage: boolean;
  editionPending: boolean;
}) {
  const { lang } = useI18n();
  const copy = tutorialText(lang);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (tutorialAutoOpen({ done: read("local", TUTORIAL_DONE_KEY), later: read("session", TUTORIAL_LATER_KEY), signedIn, accountReady, authenticatedPage, editionPending })) setOpen(true);
  }, [signedIn, accountReady, authenticatedPage, editionPending]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(TUTORIAL_OPEN_EVENT, show);
    return () => window.removeEventListener(TUTORIAL_OPEN_EVENT, show);
  }, []);

  const later = () => {
    try { sessionStorage.setItem(TUTORIAL_LATER_KEY, "1"); } catch { /* resta chiuso solo in questa pagina */ }
    setOpen(false);
  };
  const done = () => {
    try { localStorage.setItem(TUTORIAL_DONE_KEY, "done"); } catch { /* verrà riproposto */ }
    later();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) later(); }}>
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto rounded-lg p-5 sm:p-6">
        <div className="pr-8">
          <DialogTitle className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            MailCripty · {copy.heading}
          </DialogTitle>
          <DialogDescription className="sr-only">{copy.intro}</DialogDescription>
        </div>
        <TutorialDeck onSkip={done} onLater={later} onFinish={done} onNavigate={done} />
      </DialogContent>
    </Dialog>
  );
}
