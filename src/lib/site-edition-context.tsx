import { createContext, useContext, type ReactNode } from "react";
import { SITE_EDITIONS, type SiteEdition } from "@/lib/site-edition";

const EditionContext = createContext<SiteEdition>("international");

export function SiteEditionProvider({ edition, children }: { edition: SiteEdition; children: ReactNode }) {
  return <EditionContext.Provider value={edition}>{children}</EditionContext.Provider>;
}

export function useSiteEdition() {
  const edition = useContext(EditionContext);
  return { edition, ...SITE_EDITIONS[edition] };
}