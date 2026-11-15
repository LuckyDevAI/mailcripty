import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";
import { startupText } from "@/lib/i18n-startup";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

const SETTINGS_EVENT = "mailcripty:cookie-settings";
export function CookieSettingsButton({ compact = false }: { compact?: boolean }) {
  const { lang } = useI18n();
  return <Button variant={compact ? "link" : "secondary"} size="sm" className={compact ? "h-auto p-0 text-[11px] text-muted-foreground" : "h-auto min-h-8 whitespace-normal"} onClick={() => window.dispatchEvent(new Event(SETTINGS_EVENT))}><Cookie />{startupText(lang, "settings")}</Button>;
}

export function CookieConsent({ automatic, hidden = false }: { automatic: boolean; hidden?: boolean }) {
  const { lang } = useI18n();
  const [banner, setBanner] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [gpc, setGpc] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    let active = true;
    const sync = () => {
      setGpc((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
      setAnalytics(readChoice("analytics") === "granted");
      void needsAnswer(["analytics"]).then((needed) => { if (active) setBanner(needed); });
    };
    const open = () => { sync(); setSettings(true); };
    sync();
    const unsubscribe = onConsentChange(sync);
    window.addEventListener(SETTINGS_EVENT, open);
    return () => { active = false; unsubscribe(); window.removeEventListener(SETTINGS_EVENT, open); };
  }, []);
  const visible = !hidden && (settings || (banner && automatic));
  useEffect(() => { if (visible) panel.current?.focus(); }, [visible, settings]);
  const save = (granted: boolean) => { saveChoices({ analytics: granted && !gpc ? "granted" : "denied" }); setSettings(false); setBanner(false); };
  if (!visible) return null;
  return <section ref={panel} tabIndex={-1} role="dialog" aria-modal="false" aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto rounded-lg border border-border bg-background p-5 text-foreground shadow-panel sm:bottom-6">
    <div className="flex items-center justify-between gap-3"><h2 id="cookie-title" className="flex items-center gap-2 text-base font-semibold"><ShieldCheck className="size-4 text-primary" />{startupText(lang, settings ? "settings" : "consentTitle")}</h2>{settings && <Button size="icon" variant="ghost" aria-label={startupText(lang, "close")} onClick={() => setSettings(false)}><X /></Button>}</div>
    <h3 className="mt-4 text-sm font-semibold">{startupText(lang, "noticeTitle")}</h3>
    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{startupText(lang, "notice")}</p>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{startupText(lang, "counts")} {startupText(lang, "clicks")}</p>
    <Link to="/privacy" className="mt-2 inline-block text-xs underline">{startupText(lang, "privacy")}</Link>
    {settings ? <div className="mt-4 space-y-4">
      <div className="border-t border-border pt-3"><p className="text-sm font-semibold">{startupText(lang, "necessary")}</p><p className="mt-1 text-xs text-muted-foreground">{startupText(lang, "necessaryInfo")}</p></div>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3"><label htmlFor="cookie-analytics" className="min-w-0 text-sm">{startupText(lang, "provider")}</label><Switch id="cookie-analytics" checked={analytics && !gpc} disabled={gpc} onCheckedChange={setAnalytics} /></div>
      {gpc && <p className="text-xs text-muted-foreground">{startupText(lang, "gpc")}</p>}
      <Button variant="secondary" className="h-auto min-h-9 w-full whitespace-normal" onClick={() => save(analytics)}>{startupText(lang, "save")}</Button>
    </div> : <>
      <div className="mt-4 grid grid-cols-2 gap-3"><Button variant="secondary" className="h-auto min-h-10 whitespace-normal" onClick={() => save(true)}>{startupText(lang, "accept")}</Button><Button variant="secondary" className="h-auto min-h-10 whitespace-normal" onClick={() => save(false)}>{startupText(lang, "reject")}</Button></div>
      <Button variant="link" className="mt-2 h-auto min-h-8 w-full whitespace-normal" onClick={() => { setAnalytics(readChoice("analytics") === "granted"); setSettings(true); }}>{startupText(lang, "settings")}</Button>
    </>}
  </section>;
}