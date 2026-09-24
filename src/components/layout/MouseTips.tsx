import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";

const KEY = "mailcripty:mouse-tips";
const EVT = "mailcripty:mouse-tips-changed";

export function getTipsEnabled() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setTipsEnabled(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(EVT));
}

const SELECTOR =
  "[data-tip],[title],button[aria-label],a[aria-label],[role=menuitem][aria-label],button,a[href],[role=tab],select";

function tipFor(el: HTMLElement): string {
  const saved = el.getAttribute("data-tip") || el.getAttribute("data-tip-title");
  if (saved) return saved;
  const title = el.getAttribute("title");
  if (title) {
    el.setAttribute("data-tip-title", title);
    el.removeAttribute("title");
    return title;
  }
  const aria = el.getAttribute("aria-label");
  if (aria) return aria;
  const text = (el.textContent || "").replace(/\s+/g, " ").trim();
  return text.length > 0 && text.length <= 40 ? text : "";
}

/** Global uppercase tooltip layer. Reads data-tip / title / aria-label / short labels. */
export function MouseTips() {
  const [enabled, setEnabled] = useState(true);
  const [tip, setTip] = useState<{ text: string; x: number; y: number; below: boolean } | null>(null);

  useEffect(() => {
    const sync = () => setEnabled(getTipsEnabled());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      setTip(null);
      return;
    }
    let timer: number | undefined;
    const over = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(SELECTOR) as HTMLElement | null;
      window.clearTimeout(timer);
      if (!el || el.closest("[data-no-tip]")) return setTip(null);
      const text = tipFor(el);
      if (!text) return setTip(null);
      timer = window.setTimeout(() => {
        const r = el.getBoundingClientRect();
        const below = r.top < 70;
        setTip({ text, x: r.left + r.width / 2, y: below ? r.bottom + 8 : r.top - 8, below });
      }, 350);
    };
    const hide = () => {
      window.clearTimeout(timer);
      setTip(null);
    };
    document.addEventListener("mouseover", over);
    document.addEventListener("mousedown", hide);
    window.addEventListener("scroll", hide, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mousedown", hide);
      window.removeEventListener("scroll", hide, true);
    };
  }, [enabled]);

  if (!enabled || !tip) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[9999] max-w-xs rounded-md border border-border bg-popover px-3 py-1.5 text-center text-[11px] font-bold uppercase leading-snug tracking-wider text-popover-foreground shadow-lg"
      style={{
        left: Math.min(Math.max(tip.x, 90), window.innerWidth - 90),
        top: tip.y,
        transform: `translate(-50%, ${tip.below ? "0" : "-100%"})`,
      }}
    >
      {tip.text}
    </div>
  );
}

export function MouseTipsToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(getTipsEnabled()), []);
  return (
    <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
      <div>
        <p className="font-semibold">
          Suggerimenti al passaggio del mouse <span className="text-muted-foreground">( mouse tips )</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Mostra una spiegazione in MAIUSCOLO
          <br />
          sopra ogni pulsante e funzione.
        </p>
      </div>
      <Switch
        checked={on}
        aria-label="Attiva o disattiva i suggerimenti del mouse"
        onCheckedChange={(v) => {
          setOn(v);
          setTipsEnabled(v);
        }}
      />
    </div>
  );
}
