import { useState } from "react";
import { Monitor, Apple, Terminal, Download, Copy, Check, ShieldCheck } from "lucide-react";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";
import {
  DESKTOP_CHECKSUMS,
  DESKTOP_HASH_COMMANDS,
  DESKTOP_VERSION,
  type DesktopPlatform,
} from "@/lib/desktop-checksums";
import { useI18n } from "@/lib/i18n";

export function DesktopDownloads() {
  const { t } = useI18n();
  const [copied, setCopied] = useState<DesktopPlatform | null>(null);

  const copyHash = async (platform: DesktopPlatform) => {
    try {
      await navigator.clipboard.writeText(DESKTOP_CHECKSUMS[platform]);
      setCopied(platform);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard non disponibile: l'hash resta comunque leggibile a schermo */
    }
  };

  const builds = [
    {
      name: "Windows",
      platform: "win32" as DesktopPlatform,
      icon: Monitor,
      detail: "x64 · installazione guidata (.zip → Installa-MailCripty.bat)",
      hint: t("desktop.win"),
      url: winAsset.url,
    },
    {
      name: "macOS",
      platform: "darwin" as DesktopPlatform,
      icon: Apple,
      detail: "Intel/Rosetta · (.zip)",
      hint: t("desktop.mac"),
      url: macAsset.url,
    },
    {
      name: "Linux",
      platform: "linux" as DesktopPlatform,
      icon: Terminal,
      detail: "x64 · (.tar.gz)",
      hint: t("desktop.linux"),
      url: linuxAsset.url,
    },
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
            <div
              key={b.name}
              className="group rounded-xl border border-border bg-surface-raised p-3 transition-colors hover:border-primary"
            >
              <a href={b.url} download className="block">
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

              <button
                type="button"
                onClick={() => copyHash(b.platform)}
                title={DESKTOP_HASH_COMMANDS[b.platform]}
                className="mt-2.5 flex w-full items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-left font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              >
                {copied === b.platform ? (
                  <Check className="size-3 shrink-0 text-primary" />
                ) : (
                  <Copy className="size-3 shrink-0" />
                )}
                <span className="truncate">
                  SHA-256 {DESKTOP_CHECKSUMS[b.platform].slice(0, 16)}…
                </span>
              </button>
            </div>
          ))}
        </div>

        <p className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          <ShieldCheck className="size-3 text-primary" />
          v{DESKTOP_VERSION} · {t("desktop.unsigned")}
        </p>
        <p className="mt-1 text-[10px] text-muted-foreground">{t("desktop.verify")}</p>
      </div>
    </section>
  );
}
