import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import {
  CalendarDays, ChevronLeft, ChevronRight, Download, Inbox, Loader2, Plus, Trash2, Upload, X,
} from "lucide-react";
import {
  CalendarImportError, MAX_CALENDAR_FILE_BYTES, exportCalendarIcs, parseCalendarIcs,
  partitionCalendarDuplicates, type CalendarEventDraft, type CalendarEventRecord,
} from "@/lib/calendar-ics";
import { calendarCopy, formatCalendarReminder } from "@/lib/i18n-calendar";
import { CalendarReminderFields } from "@/components/calendar/CalendarReminderFields";
import {
  DEFAULT_CALENDAR_REMINDER_MINUTES,
  eventReminderOffsets,
  normalizeCalendarReminderOffsets,
} from "@/lib/mail-cron-rules";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => ({
    meta: [
      { title: "Calendario — MAILCRIPTY" },
      {
        name: "description",
        content: "Organizza, importa ed esporta eventi e promemoria email direttamente nel tuo account MailCripty.",
      },
      { property: "og:title", content: "Calendario — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Eventi privati con promemoria via email e trasferimento manuale tramite file .ics.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarPage,
});

type EventRow = Omit<CalendarEventRecord, "startsAt" | "endsAt" | "allDay" | "reminderMinutes" | "reminderMinutesList" | "sourceUid"> & {
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  reminder_minutes: number | null;
  reminder_offsets_minutes: number[] | null;
  reminder_sent_offsets_minutes: number[];
  source_uid: string | null;
};

type ImportPreview = {
  fileName: string;
  fresh: CalendarEventDraft[];
  found: number;
  duplicates: number;
  skipped: number;
};

function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function eventDayKey(event: Pick<EventRow, "starts_at" | "all_day">): string {
  return event.all_day ? event.starts_at.slice(0, 10) : localDayKey(new Date(event.starts_at));
}

function monthMatrix(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days: (Date | null)[] = Array.from({ length: offset }, () => null);
  const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= total; day += 1) {
    days.push(new Date(cursor.getFullYear(), cursor.getMonth(), day));
  }
  while (days.length % 7 !== 0) days.push(null);
  return days;
}

function CalendarPage() {
  const { lang } = useI18n();
  const copy = calendarCopy(lang);
  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => localDayKey(new Date()));
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [reminderOffsets, setReminderOffsets] = useState<number[]>([...DEFAULT_CALENDAR_REMINDER_MINUTES]);
  const [reminder, setReminder] = useState("30");
  const [reminderUnit, setReminderUnit] = useState(1);
  const [reminderOn, setReminderOn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    const all: EventRow[] = [];
    let from = 0;
    let failed = false;
    while (true) {
      const { data, error } = await supabase
        .from("calendar_events")
        .select("id, title, description, location, starts_at, ends_at, all_day, reminder_minutes, reminder_offsets_minutes, reminder_sent_offsets_minutes, source_uid")
        .order("starts_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + 999);
      if (error) {
        toast.error(copy.loadError, { description: error.message });
        failed = true;
        break;
      }
      const rows = (data as EventRow[] | null) ?? [];
      all.push(...rows);
      if (rows.length < 1000) break;
      from += rows.length;
    }
    if (!failed) setEvents(all);
    setLoading(false);
  }, [userId, copy.loadError]);

  useEffect(() => {
    void load();
  }, [load]);

  const byDay = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const event of events) {
      const key = eventDayKey(event);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return map;
  }, [events]);

  const dayEvents = byDay.get(selected) ?? [];

  const handleCreate = async () => {
    if (title.trim().length < 2 || !startsAt) {
      toast.error(copy.missingFields);
      return;
    }
    if (!userId) return;
    const customReminder = reminderOn && reminder && Number(reminder) > 0
      ? Math.round(Number(reminder) * reminderUnit)
      : null;
    const reminderOffsetsToSave = normalizeCalendarReminderOffsets([
      ...reminderOffsets,
      ...(customReminder === null ? [] : [customReminder]),
    ]);
    setSaving(true);
    const { error } = await supabase.from("calendar_events").insert({
      user_id: userId,
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: new Date(startsAt).toISOString(),
      reminder_minutes: null,
      reminder_offsets_minutes: reminderOffsetsToSave.length > 0 ? reminderOffsetsToSave : null,
    });
    setSaving(false);
    if (error) {
      toast.error(copy.createError, { description: error.message });
      return;
    }
    setTitle("");
    setStartsAt("");
    setLocation("");
    setDescription("");
    setReminderOffsets([...DEFAULT_CALENDAR_REMINDER_MINUTES]);
    setReminderOn(false);
    toast.success(copy.created, {
      description: reminderOffsetsToSave.length > 0
        ? copy.remindersSelected.replace(
            "{reminders}",
            reminderOffsetsToSave.map((minutes) => formatCalendarReminder(minutes, copy)).join(", "),
          )
        : undefined,
    });
    void load();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("calendar_events").delete().eq("id", id);
    setEvents((previous) => previous.filter((event) => event.id !== id));
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_CALENDAR_FILE_BYTES) {
      toast.error(copy.fileTooLarge);
      return;
    }
    try {
      const parsed = parseCalendarIcs(await file.text(), { untitled: copy.untitled });
      const existing = events.map((event) => ({
        sourceUid: event.source_uid,
        title: event.title,
        startsAt: event.starts_at,
        endsAt: event.ends_at,
        allDay: event.all_day,
      }));
      const { fresh, duplicates } = partitionCalendarDuplicates(parsed.events, existing);
      if (fresh.length === 0) toast.info(copy.nothingToImport);
      setPreview({
        fileName: file.name,
        fresh,
        found: parsed.events.length,
        duplicates,
        skipped: parsed.skipped,
      });
    } catch (error) {
      toast.error(error instanceof CalendarImportError && error.code === "too_many" ? copy.tooMany : copy.invalidFile);
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const confirmImport = async () => {
    if (!preview || !userId || preview.fresh.length === 0) return;
    setImporting(true);
    let inserted = 0;
    let failure: string | null = null;
    for (let index = 0; index < preview.fresh.length; index += 200) {
      const batch = preview.fresh.slice(index, index + 200).map((event) => ({
        user_id: userId,
        title: event.title,
        description: event.description,
        location: event.location,
        starts_at: event.startsAt,
        ends_at: event.endsAt,
        all_day: event.allDay,
        reminder_minutes: null,
        reminder_offsets_minutes: event.reminderMinutes === null ? null : [event.reminderMinutes],
        source_uid: event.sourceUid,
      }));
      const { error } = await supabase.from("calendar_events").insert(batch);
      if (error) {
        failure = error.message;
        break;
      }
      inserted += batch.length;
    }
    setImporting(false);
    await load();
    if (failure) {
      toast.error(copy.importError, {
        description: inserted > 0 ? copy.partialImport.replace("{count}", String(inserted)) : failure,
      });
      return;
    }
    setPreview(null);
    toast.success(copy.importSuccess, {
      description: copy.importedCount.replace("{count}", String(inserted)),
    });
  };

  const handleExport = () => {
    if (events.length === 0) {
      toast.info(copy.exportEmpty);
      return;
    }
    const records: CalendarEventRecord[] = events.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      location: event.location,
      startsAt: event.starts_at,
      endsAt: event.ends_at,
      allDay: event.all_day,
      reminderMinutes: event.reminder_minutes,
      reminderMinutesList: event.reminder_offsets_minutes
        ?? (event.reminder_minutes === null ? [] : [event.reminder_minutes]),
      sourceUid: event.source_uid,
    }));
    const blob = new Blob([exportCalendarIcs(records)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mailcripty-calendario-${localDayKey(new Date())}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success(copy.exportSuccess);
  };

  const cells = monthMatrix(cursor);
  const todayKey = localDayKey(new Date());

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <p className="font-mono text-sm font-semibold tracking-[0.18em]">{copy.title.toLocaleUpperCase(copy.locale)}</p>
              <p className="text-xs text-muted-foreground">{copy.subtitle}</p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link to="/mailcripty">
              <Inbox className="size-4" /> {copy.back}
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-6 py-8 lg:grid-cols-[1fr_340px]">
        <section className="flex flex-wrap items-center justify-between gap-4 lg:col-span-2">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold">{copy.transferTitle}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{copy.transferDescription}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".ics,text/calendar"
              className="sr-only"
              aria-label={copy.chooseFile}
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={loading}>
              <Upload className="size-4" /> {copy.import}
            </Button>
            <Button variant="secondary" onClick={handleExport} disabled={loading}>
              <Download className="size-4" /> {copy.export}
            </Button>
          </div>
        </section>

        <section className="panel p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CalendarDays className="size-4 text-primary" />
              {cursor.toLocaleDateString(copy.locale, { month: "long", year: "numeric" })}
            </h2>
            <div className="flex gap-1">
              <Button
                variant="secondary"
                size="sm"
                aria-label={copy.previousMonth}
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label={copy.nextMonth}
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wide text-muted-foreground">
            {copy.weekdays.map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <div key={`empty-${index}`} className="h-16 rounded-lg" />;
              const key = localDayKey(day);
              const count = (byDay.get(key) ?? []).length;
              const isSelected = key === selected;
              return (
                <button
                  key={key}
                  onClick={() => setSelected(key)}
                  className={`h-16 rounded-lg border p-1 text-left text-xs transition-colors ${
                    isSelected ? "border-primary bg-primary/10" : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <span className={key === todayKey ? "font-bold text-primary" : ""}>{day.getDate()}</span>
                  {count > 0 && (
                    <span
                      title={(byDay.get(key) ?? []).map((event) => event.title).join(", ")}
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
              {new Date(`${selected}T12:00:00`).toLocaleDateString(copy.locale, { dateStyle: "full" })}
            </h3>
            {loading && <Loader2 className="size-5 animate-spin text-primary" />}
            {!loading && dayEvents.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                {copy.noEvents}
              </p>
            )}
            {dayEvents.map((event) => (
              <article
                key={event.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{event.title}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {event.all_day ? copy.allDay : new Date(event.starts_at).toLocaleTimeString(copy.locale, {
                      hour: "2-digit", minute: "2-digit",
                    })}
                    {event.location ? ` · ${event.location}` : ""}
                    {eventReminderOffsets(event).length > 0
                      ? ` · ${copy.reminderWord} ${eventReminderOffsets(event).map((minutes) => formatCalendarReminder(minutes, copy)).join(", ")} ${copy.before}`
                      : ""}
                  </p>
                  {event.description && (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{event.description}</p>
                  )}
                </div>
                <button
                  aria-label={copy.deleteEvent}
                  onClick={() => void handleDelete(event.id)}
                  className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="panel h-fit p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Plus className="size-4 text-primary" /> {copy.newEvent}
          </h2>
          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="e-title">{copy.eventTitle}</Label>
              <Input id="e-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-start">{copy.start}</Label>
              <Input id="e-start" type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-loc">{copy.location}</Label>
              <Input id="e-loc" value={location} onChange={(event) => setLocation(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e-desc">{copy.notes}</Label>
              <Textarea id="e-desc" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} />
            </div>
            <CalendarReminderFields value={reminderOffsets} onChange={setReminderOffsets} copy={copy} disabled={saving} />
            <div className="space-y-2 border-t border-border pt-3">
              <Label htmlFor="e-rem" className="block">{copy.customReminder}</Label>
              {reminderOn ? (
                <div className="flex items-center gap-2">
                  <select
                    aria-label={copy.reminderType}
                    value="email"
                    onChange={() => undefined}
                    className="h-10 rounded-md border border-primary bg-background px-2 text-sm text-foreground"
                  >
                    <option value="email">{copy.email}</option>
                  </select>
                  <Input
                    id="e-rem"
                    type="number"
                    min={1}
                    value={reminder}
                    onChange={(event) => setReminder(event.target.value)}
                    className="w-16"
                  />
                  <select
                    aria-label={copy.reminderUnit}
                    value={reminderUnit}
                    onChange={(event) => setReminderUnit(Number(event.target.value))}
                    className="h-10 flex-1 rounded-md border border-primary bg-background px-2 text-sm text-foreground"
                  >
                    <option value={1}>{copy.minutes}</option>
                    <option value={60}>{copy.hours}</option>
                    <option value={1440}>{copy.days}</option>
                    <option value={10080}>{copy.weeks}</option>
                  </select>
                  <button
                    type="button"
                    aria-label={copy.removeReminder}
                    onClick={() => setReminderOn(false)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setReminderOn(true)} className="text-sm font-semibold text-primary hover:underline">
                  {copy.addReminder}
                </button>
              )}
            </div>
            <Button className="w-full" disabled={saving} onClick={() => void handleCreate()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              {copy.create}
            </Button>
          </div>
        </section>
      </main>

      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open && !importing) setPreview(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{copy.previewTitle}</DialogTitle>
            <DialogDescription>{copy.previewDescription}</DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="space-y-4">
              <p className="truncate text-sm font-medium" title={preview.fileName}>{preview.fileName}</p>
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-lg border border-border bg-surface p-4 text-sm">
                <dt>{copy.found}</dt><dd className="font-mono font-semibold">{preview.found}</dd>
                <dt>{copy.duplicates}</dt><dd className="font-mono font-semibold">{preview.duplicates}</dd>
                <dt>{copy.unreadable}</dt><dd className="font-mono font-semibold">{preview.skipped}</dd>
                <dt className="border-t border-border pt-3 font-semibold">{copy.toImport}</dt>
                <dd className="border-t border-border pt-3 font-mono font-semibold text-primary">{preview.fresh.length}</dd>
              </dl>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>{copy.recurrenceNote}</p>
                <p>{copy.pastReminderNote}</p>
                <p>{copy.privacyNote}</p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="secondary" disabled={importing} onClick={() => setPreview(null)}>{copy.cancel}</Button>
            <Button disabled={importing || !preview || preview.fresh.length === 0} onClick={() => void confirmImport()}>
              {importing && <Loader2 className="size-4 animate-spin" />}
              {importing ? copy.importing : copy.confirmImport.replace("{count}", String(preview?.fresh.length ?? 0))}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SiteFooter />
    </div>
  );
}
