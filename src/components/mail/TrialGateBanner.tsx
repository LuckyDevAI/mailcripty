import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { isDesktopApp, isMobileApp, openPlansInBrowser } from "@/lib/platform";

/** Avviso per i nuovi account senza prova attiva: il blocco vero è nel database. */
export function TrialGateBanner() {
  const { t } = useI18n();
  const [noAccess, setNoAccess] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    void (supabase.rpc as any)("my_mail_access").then(({ data, error }: { data: boolean | null; error: unknown }) => {
      if (!error && data === false) setNoAccess(true);
    });
  }, []);

  if (!noAccess) return null;
  if (isMobileApp()) {
    return <div className="border-b border-gold/40 bg-gold/10 px-6 py-3 text-center text-sm text-muted-foreground">{t("pricing.mobileNote")}</div>;
  }
  if (isDesktopApp()) {
    return (
      <div className="border-b border-gold/40 bg-gold/10 px-6 py-3 text-center text-sm">
        <button type="button" onClick={openPlansInBrowser} className="font-semibold text-primary underline">{t("pricing.openBrowser")}</button>
      </div>
    );
  }
  return (
    <div className="border-b border-gold/40 bg-gold/10 px-6 py-3 text-center text-sm">
      <span className="font-semibold text-gold">{t("pricing.startFree")}</span>{" "}
      <span className="text-muted-foreground">— {t("plan.free.tagline")}.</span>{" "}
      <Link to="/piani" className="font-semibold text-primary underline">
        {t("plans.freeTitle")}
      </Link>
    </div>
  );
}
