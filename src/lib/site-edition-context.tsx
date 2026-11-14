import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SITE_EDITIONS, type SiteEdition } from "@/lib/site-edition";
import { saveEditionToAccount, syncAccountPreferences, saveConsentToAccount } from "@/lib/account-preferences";
import { onConsentChange } from "@/lib/consent";
import { supabase } from "@/integrations/supabase/client";
import { parseEditionPreference, EDITION_PREFERENCE_KEY } from "@/lib/startup-preferences";

const EditionContext = createContext({ edition: "international" as SiteEdition, ready: false, needsChoice: false, setEdition: (_edition: SiteEdition) => {} });

export function SiteEditionProvider({ edition, children }: { edition: SiteEdition; children: ReactNode }) {
  const [chosen, setChosen] = useState(edition);
  const [ready, setReady] = useState(false);
  const [needsChoice, setNeedsChoice] = useState(false);
  useEffect(() => {
    let saved: SiteEdition | null = null;
    try { saved = parseEditionPreference(localStorage.getItem(EDITION_PREFERENCE_KEY)); } catch { /* Storage unavailable: ask explicitly. */ }
    if (saved) setChosen(saved);
    setNeedsChoice(!saved);
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== EDITION_PREFERENCE_KEY && event.key !== null) return;
      const next = parseEditionPreference(event.newValue);
      if (next) setChosen(next);
      setNeedsChoice(!next);
    };
    window.addEventListener("storage", sync);
    const apply = (next: SiteEdition) => {
      try { localStorage.setItem(EDITION_PREFERENCE_KEY, next); } catch { /* tab only */ }
      setChosen(next);
      setNeedsChoice(false);
    };
    const runSync = () => {
      let local: SiteEdition | null = null;
      try { local = parseEditionPreference(localStorage.getItem(EDITION_PREFERENCE_KEY)); } catch { /* none */ }
      void syncAccountPreferences(apply, local).catch(() => {});
    };
    runSync();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => { if (event === "SIGNED_IN") runSync(); });
    const offConsent = onConsentChange(() => { saveConsentToAccount(); });
    return () => { window.removeEventListener("storage", sync); sub.subscription.unsubscribe(); offConsent(); };
  }, []);
  const setEdition = (next: SiteEdition) => {
    try { localStorage.setItem(EDITION_PREFERENCE_KEY, next); } catch { /* Choice remains usable in this tab. */ }
    setChosen(next);
    setNeedsChoice(false);
    saveEditionToAccount(next);
  };
  return <EditionContext.Provider value={{ edition: chosen, ready, needsChoice, setEdition }}>{children}</EditionContext.Provider>;
}

export function useSiteEdition() {
  const value = useContext(EditionContext);
  return { ...value, ...SITE_EDITIONS[value.edition] };
}