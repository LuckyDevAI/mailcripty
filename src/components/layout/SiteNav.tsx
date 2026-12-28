import { Link } from "@tanstack/react-router";
import { Download, Newspaper, Tag } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const linkClass =
  "inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground no-underline transition-colors hover:text-foreground sm:text-xs sm:tracking-[0.18em]";

export function SiteNav({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <nav className={`flex flex-wrap items-center gap-3 sm:gap-4 ${className}`}>
      <Link to="/piani" className={linkClass}>
        <Tag className="size-3.5" />
        {t("nav.pricing")}
      </Link>
      <Link to="/download" className={linkClass}>
        <Download className="size-3.5" />
        {t("nav.download")}
      </Link>
      <Link to="/blog" className={linkClass}>
        <Newspaper className="size-3.5" />
        {t("nav.blog")}
      </Link>
    </nav>
  );
}
