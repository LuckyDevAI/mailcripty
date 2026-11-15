import { useState } from "react";
import { AlarmClock, Check, Clock, MailOpen, Mail, MoreHorizontal, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Props = {
  isRead: boolean;
  snoozedUntil: string | null;
  onSetRead: (read: boolean) => void;
  onSnooze: (iso: string | null) => void;
  /** "dots" = menu completo con i tre puntini, "snooze" = solo pulsante Posticipa */
  mode?: "dots" | "snooze";
  /** Il messaggio è attualmente marcato come spam */
  isSpam?: boolean;
  onReportSpam?: () => void;
  onReportNotSpam?: () => void;
};

function toLocalDate(date: Date) {
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60000).toISOString().slice(0, 10);
}

/** Menu azioni per le email ricevute: stato di lettura e rinvio programmato. */
export function MessageActionsMenu({
  isRead,
  snoozedUntil,
  onSetRead,
  onSnooze,
  mode = "dots",
  isSpam = false,
  onReportSpam,
  onReportNotSpam,
}: Props) {
  const [customDate, setCustomDate] = useState("");
  const [customHm, setCustomHm] = useState({ h: new Date().getHours(), m: 0 });

  // Ora/minuto predefiniti: prossimo slot da 10 minuti
  const [hm, setHm] = useState(() => {
    const d = new Date();
    let h = d.getHours();
    let m = Math.ceil((d.getMinutes() + 1) / 10) * 10;
    if (m >= 60) {
      m = 0;
      h = (h + 1) % 24;
    }
    return { h, m };
  });

  const applyHourMinute = () => {
    const d = new Date();
    d.setHours(hm.h, hm.m, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    onSnooze(d.toISOString());
  };

  const quick = (hours: number) => {
    const d = new Date(Date.now() + hours * 3600_000);
    onSnooze(d.toISOString());
  };

  const tomorrowMorning = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
    onSnooze(d.toISOString());
  };

  const isSnooze = mode === "snooze";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {isSnooze ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Posticipa"
            className="shrink-0 gap-1.5 px-2 text-xs text-primary [&_svg]:size-3.5"
          >
            <AlarmClock /> Posticipa
          </Button>
        ) : (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Altre azioni"
            title="Altre azioni"
            className="size-8 shrink-0 border-transparent bg-transparent text-muted-foreground hover:text-primary"
          >
            <MoreHorizontal />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 bg-popover">
        {!isSnooze && (
          <>
            <DropdownMenuLabel>Stato</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onSetRead(true)} disabled={isRead}>
              <MailOpen className="size-4" /> Segna già letta
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onSetRead(false)} disabled={!isRead}>
              <Mail className="size-4" /> Segna da leggere
            </DropdownMenuItem>
            {(onReportSpam || onReportNotSpam) && (
              <>
                <DropdownMenuLabel>Antispam</DropdownMenuLabel>
                {!isSpam && onReportSpam && (
                  <DropdownMenuItem onSelect={() => onReportSpam()}>
                    <ShieldAlert className="size-4 text-destructive" /> Aggiungi a Spam
                  </DropdownMenuItem>
                )}
                {onReportNotSpam && (
                  <DropdownMenuItem onSelect={() => onReportNotSpam()}>
                    <ShieldCheck className="size-4 text-primary" /> Non è spam e aggiungi a rubrica
                  </DropdownMenuItem>
                )}
              </>
            )}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel className="flex items-center gap-2">
          <AlarmClock className="size-4 text-primary" /> Posticipa
        </DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => quick(1)}>Tra 1 ora</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => quick(3)}>Tra 3 ore</DropdownMenuItem>
        <DropdownMenuItem onSelect={tomorrowMorning}>Domani mattina (08:00)</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => quick(24 * 7)}>Tra una settimana</DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            const d = new Date();
            d.setMonth(d.getMonth() + 1);
            onSnooze(d.toISOString());
          }}
        >
          Tra 1 mese
        </DropdownMenuItem>

        <DropdownMenuLabel className="flex items-center gap-2">
          <Clock className="size-4 text-primary" /> Ora e minuti
        </DropdownMenuLabel>
        <div
          className="flex items-center gap-2 px-2 py-1"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <select
            aria-label="Ora"
            value={hm.h}
            onChange={(e) => setHm((s) => ({ ...s, h: Number(e.target.value) }))}
            className="w-full min-w-0 rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
          >
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>
                {String(i).padStart(2, "0")}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted-foreground">:</span>
          <select
            aria-label="Minuti"
            value={hm.m}
            onChange={(e) => setHm((s) => ({ ...s, m: Number(e.target.value) }))}
            className="w-full min-w-0 rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
          >
            {[0, 10, 20, 30, 40, 50].map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, "0")}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            onClick={applyHourMinute}
            aria-label="Conferma ora e minuti"
          >
            <Check className="size-4" />
          </Button>
        </div>

        <div
          className="space-y-2 px-2 py-2"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <label className="block space-y-1 text-[11px] text-muted-foreground">
            Data
            <input
              type="date"
              min={toLocalDate(new Date())}
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
            />
          </label>
          <div
            className="flex items-end gap-2"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <label className="min-w-0 flex-1 space-y-1 text-[11px] text-muted-foreground">
              Ora
              <select
                aria-label="Ora"
                value={customHm.h}
                onChange={(e) => setCustomHm((s) => ({ ...s, h: Number(e.target.value) }))}
                className="w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {String(i).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0 flex-1 space-y-1 text-[11px] text-muted-foreground">
              Minuti
              <select
                aria-label="Minuti"
                value={customHm.m}
                onChange={(e) => setCustomHm((s) => ({ ...s, m: Number(e.target.value) }))}
                className="w-full rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground"
              >
                {[0, 10, 20, 30, 40, 50].map((m) => (
                  <option key={m} value={m}>
                    {String(m).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>
            <Button
              size="sm"
              variant="secondary"
              disabled={!customDate}
              onClick={() => {
                if (!customDate) return;
                const d = new Date(
                  `${customDate}T${String(customHm.h).padStart(2, "0")}:${String(customHm.m).padStart(2, "0")}`,
                );
                if (Number.isNaN(d.getTime())) return;
                if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
                onSnooze(d.toISOString());
                setCustomDate("");
              }}
              aria-label="Conferma data e ora"
            >
              <Check className="size-4" />
            </Button>
          </div>
        </div>

        {snoozedUntil && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onSnooze(null)}>
              Annulla rinvio ({new Date(snoozedUntil).toLocaleString("it-IT")})
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
