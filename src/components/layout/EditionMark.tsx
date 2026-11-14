import { Globe2, ShieldCheck } from "lucide-react";
import { useSiteEdition } from "@/lib/site-edition-context";
import { useI18n } from "@/lib/i18n";

/** A domain identifies an edition, not a separate data-residency guarantee. */
export function EditionMark() {
  const { edition } = useSiteEdition();
  const { t } = useI18n();
  const european = edition === "european";
  const Icon = european ? ShieldCheck : Globe2;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
      <Icon className="size-3.5 shrink-0 text-primary" />
      {t(european ? "edition.european" : "edition.international")}
      {european && <span className="text-muted-foreground">· {t("edition.madeInEU")}</span>}
    </span>
  );
}