import { Monitor, Apple, Terminal, Download } from "lucide-react";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";
import { useI18n } from "@/lib/i18n";

export function DesktopDownloads() {
  const { t } = useI18n();

  const builds = [
    {
      name: "Windows",
      icon: Monitor,
      detail: "x64 · installazione guidata (.zip → Installa-MailCripty.bat)",
      hint: t("desktop.win"),
      url: winAsset.url,
    },
    { name: "macOS", icon: Apple, detail: "Intel/Rosetta · (.zip)", hint: t("desktop.mac"), url: macAsset.url },
    { name: "Linux", icon: Terminal, detail: "x64 · (.tar.gz)", hint: t("desktop.linux"), url: linuxAsset.url },
  ];

  return (
    <section id="desktop" className="mx-auto w-full max-w-6xl px-6 pb-8">
      <div className="panel p-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {t("desktop.kicker")}
        </p>
        <h2 className="mt-1 text-balance text-xl font-semibold">{t("desktop.title")}</h2>
        <p className="mt-1 max-w-2xl text-pretty text-xs text-muted-foreground">{t("desktop.desc")}</p>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {builds.map((b) => (
            <a
              key={b.name}
              href={b.url}
              download
              className="group rounded-xl border border-border bg-surface-raised p-3 transition-colors hover:border-primary"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex shrink-0 rounded-lg border border-border bg-surface p-1.5 text-primary">
                  <b.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold leading-tight">{b.name}</p>
                  <p className="text-[11px] text-muted-foreground">{b.detail}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-primary">
                    <Download className="size-3" /> {t("desktop.download")}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{b.hint}</p>
                </div>
              </div>
            </a>
          ))}
        </div>

        <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {t("desktop.unsigned")}
        </p>
      </div>
    </section>
  );
}
