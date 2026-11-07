import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const linkClass =
  "inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground";

export function SiteNav({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <nav className={`items-center gap-4 ${className}`}>
      <Link to="/blog" className={linkClass}>
        {t("nav.blog")}
      </Link>
      <Link to="/piani" className={linkClass}>
        {t("nav.pricing")}
      </Link>
      <Link to="/desktop" className={linkClass}>
        <Download className="size-3.5" />
        {t("nav.download")}
      </Link>
    </nav>
  );
}
