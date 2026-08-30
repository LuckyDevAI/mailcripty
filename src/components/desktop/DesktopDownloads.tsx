import { Monitor, Apple, Terminal, Download } from "lucide-react";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";

const builds = [
  {
    name: "Windows",
    icon: Monitor,
    detail: "x64 · portatile (.zip)",
    hint: "Estrai e avvia MailCripty.exe",
    url: winAsset.url,
  },
  {
    name: "macOS",
    icon: Apple,
    detail: "Intel/Rosetta · (.zip)",
    hint: "Estrai MailCripty.app in Applicazioni",
    url: macAsset.url,
  },
  {
    name: "Linux",
    icon: Terminal,
    detail: "x64 · (.tar.gz)",
    hint: "Estrai ed esegui ./MailCripty",
    url: linuxAsset.url,
  },
];

export function DesktopDownloads() {
  return (
    <section id="desktop" className="mx-auto w-full max-w-6xl px-6 pb-16">
      <div className="panel p-8">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
          App desktop
        </p>
        <h2 className="mt-2 text-2xl font-semibold">
          MailCripty fuori dal browser
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Finestra dedicata, sessione persistente e nessuna barra degli indirizzi. La cifratura
          end-to-end resta identica: le chiavi restano sul tuo computer.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {builds.map((b) => (
            <a
              key={b.name}
              href={b.url}
              download
              className="group rounded-xl border border-border bg-surface-raised p-5 transition-colors hover:border-primary"
            >
              <span className="inline-flex rounded-lg border border-border bg-surface p-2 text-primary">
                <b.icon className="size-5" />
              </span>
              <p className="mt-3 font-mono font-semibold">{b.name}</p>
              <p className="text-xs text-muted-foreground">{b.detail}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary">
                <Download className="size-3.5" /> Scarica
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">{b.hint}</p>
            </a>
          ))}
        </div>

        <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Pacchetti non firmati: al primo avvio il sistema può chiedere conferma.
        </p>
      </div>
    </section>
  );
}
