import { ShieldCheck } from "lucide-react";
import { useSiteEdition } from "@/lib/site-edition-context";
import { useI18n } from "@/lib/i18n";

/** A domain identifies an edition, not a separate data-residency guarantee. */
export function EditionMark() {
  const { edition } = useSiteEdition();
  const { t } = useI18n();
  const european = edition === "european";
  if (!european) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
      <ShieldCheck className="size-3.5 shrink-0 text-primary" />
      {t("edition.european")}
      <span className="text-muted-foreground">· {t("edition.madeInEU")}</span>
    </span>
  );
}