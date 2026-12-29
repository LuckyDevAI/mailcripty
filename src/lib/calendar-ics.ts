import ICAL from "ical.js";

export const MAX_CALENDAR_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_CALENDAR_SOURCE_EVENTS = 2000;
export const MAX_CALENDAR_EXPANDED_EVENTS = 5000;

export type CalendarEventDraft = {
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  reminderMinutes: number | null;
  sourceUid: string | null;
};

export type CalendarEventRecord = CalendarEventDraft & { id: string; reminderMinutesList?: number[] };

export type CalendarImportResult = {
  events: CalendarEventDraft[];
  skipped: number;
};

export class CalendarImportError extends Error {
  constructor(public readonly code: "invalid" | "too_many") {
    super(code);
    this.name = "CalendarImportError";
  }
}

function cleanText(value: string | null | undefined, maxLength: number): string | null {
  const cleaned = value?.replaceAll("\u0000", "").trim() ?? "";
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function storedDate(time: ICAL.Time, allDay: boolean): string {
  if (allDay) return `${time.toString().slice(0, 10)}T00:00:00.000Z`;
  return time.toJSDate().toISOString();
}

function importedReminder(component: ICAL.Component, start: ICAL.Time): number | null {
  for (const alarm of component.getAllSubcomponents("valarm")) {
    const trigger = alarm.getFirstPropertyValue("trigger");
    let minutes: number | null = null;
    if (trigger instanceof ICAL.Duration) {
      minutes = Math.round(-trigger.toSeconds() / 60);
    } else if (trigger instanceof ICAL.Time) {
      minutes = Math.round((start.toJSDate().getTime() - trigger.toJSDate().getTime()) / 60000);
    }
    if (minutes !== null && Number.isFinite(minutes) && minutes >= 0) return minutes;
  }
  return null;
}

function recurrenceStart(event: ICAL.Event, now: Date): ICAL.Time {
  const original = event.startDate;
  const current = ICAL.Time.fromJSDate(now, true).convertToZone(original.zone);
  return ICAL.Time.fromData({
    year: current.year,
    month: current.month,
    day: current.day,
    hour: original.isDate ? 0 : original.hour,
    minute: original.isDate ? 0 : original.minute,
    second: original.isDate ? 0 : original.second,
    isDate: original.isDate,
  }, original.zone);
}

function draftFromOccurrence(
  event: ICAL.Event,
  component: ICAL.Component,
  start: ICAL.Time,
  end: ICAL.Time | null,
  recurring: boolean,
  now: Date,
  untitled: string,
): CalendarEventDraft {
  const allDay = start.isDate;
  const startsAt = storedDate(start, allDay);
  const endsAt = end && end.compare(start) > 0 ? storedDate(end, allDay) : null;
  const startMs = new Date(startsAt).getTime();
  const uid = cleanText(event.uid, 500);
  return {
    title: cleanText(event.summary, 300) ?? untitled,
    description: cleanText(event.description, 10000),
    location: cleanText(event.location, 500),
    startsAt,
    endsAt,
    allDay,
    reminderMinutes: startMs > now.getTime() ? importedReminder(component, start) : null,
    sourceUid: uid ? (recurring ? `${uid}:${startsAt}` : uid) : null,
  };
}

/** Parses VEVENTs locally. Recurrences become individual events for the next 12 months. */
export function parseCalendarIcs(
  input: string,
  options: { now?: Date; untitled?: string } = {},
): CalendarImportResult {
  const now = options.now ?? new Date();
  const untitled = options.untitled ?? "Untitled";
  let calendar: ICAL.Component;
  try {
    calendar = new ICAL.Component(ICAL.parse(input));
  } catch {
    throw new CalendarImportError("invalid");
  }
  if (calendar.name !== "vcalendar") throw new CalendarImportError("invalid");
  const components = calendar.getAllSubcomponents("vevent");
  if (components.length > MAX_CALENDAR_SOURCE_EVENTS) throw new CalendarImportError("too_many");
  if (components.length === 0) throw new CalendarImportError("invalid");

  const horizonDate = new Date(now);
  horizonDate.setFullYear(horizonDate.getFullYear() + 1);
  const horizon = horizonDate.getTime();
  const events: CalendarEventDraft[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const component of components) {
    try {
      const event = new ICAL.Event(component, { strictExceptions: false });
      if (event.isRecurrenceException()) continue;
      if (!event.startDate) {
        skipped += 1;
        continue;
      }
      const recurring = event.isRecurring();
      if (!recurring) {
        const draft = draftFromOccurrence(
          event, component, event.startDate, event.endDate, false, now, untitled,
        );
        const key = recurring
          ? `${draft.sourceUid ?? "fallback"}:${draft.startsAt}`
          : (draft.sourceUid ?? `fallback:${draft.startsAt}:${draft.title}`);
        if (!seen.has(key)) {
          seen.add(key);
          events.push(draft);
        }
        continue;
      }

      const iterator = event.iterator(recurrenceStart(event, now));
      let next: ICAL.Time | null;
      let iterations = 0;
      while ((next = iterator.next())) {
        iterations += 1;
        if (iterations > MAX_CALENDAR_EXPANDED_EVENTS || events.length >= MAX_CALENDAR_EXPANDED_EVENTS) {
          throw new CalendarImportError("too_many");
        }
        if (next.toJSDate().getTime() > horizon) break;
        const details = event.getOccurrenceDetails(next);
        const draft = draftFromOccurrence(
          details.item, details.item.component, details.startDate, details.endDate,
          true, now, untitled,
        );
        const key = recurring
          ? `${draft.sourceUid ?? "fallback"}:${draft.startsAt}`
          : (draft.sourceUid ?? `fallback:${draft.startsAt}:${draft.title}`);
        if (!seen.has(key)) {
          seen.add(key);
          events.push(draft);
        }
      }
    } catch (error) {
      if (error instanceof CalendarImportError) throw error;
      skipped += 1;
    }
  }
  return { events, skipped };
}

function eventSignature(event: Pick<CalendarEventDraft, "title" | "startsAt" | "endsAt" | "allDay">): string {
  return [event.title.trim().toLocaleLowerCase(), event.startsAt, event.endsAt ?? "", event.allDay].join("|");
}

export function partitionCalendarDuplicates<T extends CalendarEventDraft>(
  imported: T[],
  existing: Array<Pick<CalendarEventRecord, "sourceUid" | "title" | "startsAt" | "endsAt" | "allDay">>,
): { fresh: T[]; duplicates: number } {
  const sourceUids = new Set(existing.map((event) => event.sourceUid).filter(Boolean));
  const signatures = new Set(existing.map(eventSignature));
  const fresh: T[] = [];
  let duplicates = 0;
  for (const event of imported) {
    if ((event.sourceUid && sourceUids.has(event.sourceUid)) || signatures.has(eventSignature(event))) {
      duplicates += 1;
    } else {
      fresh.push(event);
      if (event.sourceUid) sourceUids.add(event.sourceUid);
      signatures.add(eventSignature(event));
    }
  }
  return { fresh, duplicates };
}

/** Creates a standards-compliant, UTF-8 iCalendar file without contacting external calendars. */
export function exportCalendarIcs(events: CalendarEventRecord[], now = new Date()): string {
  const calendar = new ICAL.Component("vcalendar");
  calendar.addPropertyWithValue("version", "2.0");
  calendar.addPropertyWithValue("prodid", "-//MailCripty//Calendar//EN");
  calendar.addPropertyWithValue("calscale", "GREGORIAN");
  calendar.addPropertyWithValue("x-wr-calname", "MailCripty");
  const stamp = ICAL.Time.fromJSDate(now, true);

  for (const item of events) {
    const component = new ICAL.Component("vevent");
    component.addPropertyWithValue("uid", item.sourceUid ?? `mailcripty-${item.id}@mailcripty.com`);
    component.addPropertyWithValue("dtstamp", stamp);
    component.addPropertyWithValue("summary", item.title);
    const start = new Date(item.startsAt);
    const startTime = item.allDay
      ? ICAL.Time.fromDateString(item.startsAt.slice(0, 10))
      : ICAL.Time.fromJSDate(start, true);
    component.addPropertyWithValue("dtstart", startTime);
    if (item.endsAt) {
      const endTime = item.allDay
        ? ICAL.Time.fromDateString(item.endsAt.slice(0, 10))
        : ICAL.Time.fromJSDate(new Date(item.endsAt), true);
      component.addPropertyWithValue("dtend", endTime);
    }
    if (item.description) component.addPropertyWithValue("description", item.description);
    if (item.location) component.addPropertyWithValue("location", item.location);
    const reminders = item.reminderMinutesList ?? (item.reminderMinutes === null ? [] : [item.reminderMinutes]);
    for (const minutes of [...new Set(reminders)].filter((value) => value >= 0)) {
      const alarm = new ICAL.Component("valarm");
      alarm.addPropertyWithValue("action", "DISPLAY");
      alarm.addPropertyWithValue("description", item.title);
      alarm.addPropertyWithValue("trigger", ICAL.Duration.fromSeconds(-minutes * 60));
      component.addSubcomponent(alarm);
    }
    calendar.addSubcomponent(component);
  }
  return calendar.toString();
}
