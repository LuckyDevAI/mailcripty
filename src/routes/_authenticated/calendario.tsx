import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CalendarDays, ChevronLeft, ChevronRight, Inbox, Loader2, Plus, Trash2, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => ({
    meta: [
      { title: "Calendario — MAILCRIPTY" },
      {
        name: "description",
        content: "Organizza eventi e promemoria email direttamente nel tuo account MailCripty.",
      },
      { property: "og:title", content: "Calendario — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Eventi privati con promemoria via email, protetti dal tuo account MailCripty.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarPage,
});

type EventRow = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  reminder_minutes: number | null;
};

const WEEKDAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

function monthMatrix(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days: (Date | null)[] = Array.from({ length: offset }, () => null);
  const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= total; d += 1) {
    days.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
  }
  while (days.length % 7 !== 0) days.push(null);
  return days;
}

function CalendarPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [reminder, setReminder] = useState("30");
  const [reminderUnit, setReminderUnit] = useState(1);
  const [reminderOn, setReminderOn] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from("calendar_events")
      .select("id, title, description, location, starts_at, ends_at, reminder_minutes")
      .order("starts_at", { ascending: true });
    if (error) toast.error("Eventi non caricati", { description: error.message });
    setEvents((data as EventRow[] | null) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const byDay = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const e of events) {
      const key = new Date(e.starts_at).toISOString().slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return map;
  }, [events]);

  const dayEvents = byDay.get(selected) ?? [];

  const handleCreate = async () => {
    if (title.trim().length < 2 || !startsAt) {
      toast.error("Inserisci titolo e data/ora di inizio");
      return;
    }
    if (!userId) return;
    const reminderMinutes =
      reminderOn && reminder && Number(reminder) > 0 ? Math.round(Number(reminder) * reminderUnit) : null;
    setSaving(true);
    const { error } = await supabase.from("calendar_events").insert({
      user_id: userId,
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: new Date(startsAt).toISOString(),
      reminder_minutes: reminderMinutes,
    });
    setSaving(false);
    if (error) {
      toast.error("Evento non creato", { description: error.message });
      return;
    }
    setTitle("");
    setStartsAt("");
    setLocation("");
    setDescription("");
    toast.success("Evento creato", {
      description: reminderMinutes ? `Promemoria email ${formatReminder(reminderMinutes)} prima.` : undefined,
    });
    void load();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("calendar_events").delete().eq("id", id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const cells = monthMatrix(cursor);
  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">CALENDARIO</p>
              <p className="text-xs text-muted-foreground">Eventi e promemoria via email</p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link to="/mailcripty">
              <Inbox className="size-4" /> Torna alla posta
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-6 py-8 lg:grid-cols-[1fr_340px]">
        <section className="panel p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CalendarDays className="size-4 text-primary" />
              {cursor.toLocaleDateString("it-IT", { month: "long", year: "numeric" })}
            </h2>
            <div className="flex gap-1">
              <Button
                variant="secondary"
                size="sm"
                aria-label="Mese precedente"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label="Mese successivo"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wide text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} className="h-16 rounded-lg" />;
              const key = day.toISOString().slice(0, 10);
              const count = (byDay.get(key) ?? []).length;
              const isSelected = key === selected;
              return (
                <button
                  key={key}
                  onClick={() => setSelected(key)}
                  className={`h-16 rounded-lg border p-1 text-left text-xs transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <span className={key === todayKey ? "font-bold text-primary" : ""}>
                    {day.getDate()}
                  </span>
                  {count > 0 && (
                    <span
                      title={(byDay.get(key) ?? []).map((ev) => ev.title).join(", ")}
                      className="mt-1 block truncate rounded bg-primary px-1 py-0.5 text-[10px] font-semibold text-primary-foreground"
                    >
                      {(byDay.get(key) ?? [])[0]?.title}
                      {count > 1 ? ` +${count - 1}` : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-semibold">
              {new Date(selected).toLocaleDateString("it-IT", { dateStyle: "full" })}
            </h3>
            {loading && <Loader2 className="size-5 animate-spin text-primary" />}
            {!loading && dayEvents.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nessun evento in questa data.
              </p>
            )}
            {dayEvents.map((e) => (
              <article
                key={e.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4"
              >
                <div>
                  <p className="font-semibold">{e.title}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {new Date(e.starts_at).toLocaleTimeString("it-IT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {e.location ? ` · ${e.location}` : ""}
                    {e.reminder_minutes ? ` · promemoria ${formatReminder(e.reminder_minutes)} prima` : ""}
                  </p>
                  {e.description && (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                      {e.description}
                    </p>
                  )}
                </div>
                <button
                  aria-label="Elimina evento"
                  onClick={() => void handleDelete(e.id)}
                  className="text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="panel h-fit p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Plus className="size-4 text-primary" /> Nuovo evento
          </h2>
          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="e-title">Titolo</Label>
              <Input id="e-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-start">Inizio</Label>
              <Input
                id="e-start"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-loc">Luogo</Label>
              <Input id="e-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-desc">Note</Label>
              <Textarea
                id="e-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-rem">Promemoria (prima dell'evento)</Label>
              {reminderOn ? (
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Tipo di promemoria"
                    value="email"
                    onChange={() => undefined}
                    className="h-10 rounded-md border border-primary bg-background px-2 text-sm text-foreground"
                  >
                    <option value="email">Email</option>
                  </select>
                  <Input
                    id="e-rem"
                    type="number"
                    min={1}
                    value={reminder}
                    onChange={(e) => setReminder(e.target.value)}
                    className="w-16"
                  />
                  <select
                    aria-label="Unità del promemoria"
                    value={reminderUnit}
                    onChange={(e) => setReminderUnit(Number(e.target.value))}
                    className="h-10 flex-1 rounded-md border border-primary bg-background px-2 text-sm text-foreground"
                  >
                    <option value={1}>minuti</option>
                    <option value={60}>ore</option>
                    <option value={1440}>giorni</option>
                    <option value={10080}>settimane</option>
                  </select>
                  <button
                    type="button"
                    aria-label="Rimuovi promemoria"
                    onClick={() => setReminderOn(false)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setReminderOn(true)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Aggiungi notifica
                </button>
              )}
            </div>
            <Button className="w-full" disabled={saving} onClick={() => void handleCreate()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Crea evento
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function formatReminder(min: number): string {
  if (min % 1440 === 0) return `${min / 1440} ${min === 1440 ? "giorno" : "giorni"}`;
  if (min % 60 === 0) return `${min / 60} ${min === 60 ? "ora" : "ore"}`;
  return `${min} ${min === 1 ? "minuto" : "minuti"}`;
}
