import { parseCalendarIcs } from "./calendar-ics";

export type EmailEventSource = "google" | "outlook" | "ics" | "text";

export type EmailEventSuggestion = {
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string | null;
  source: EmailEventSource;
  timeFound: boolean;
};

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

type ParsedDate = { iso: string; timeFound: boolean };

const MONTHS: Record<string, number> = {
  gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6,
  luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function cleanText(value: string | null | undefined, maxLength: number): string | null {
  const cleaned = value?.replaceAll("\u0000", "").trim() ?? "";
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function emailBodyText(body: string): string {
  return decodeEntities(
    body
      .replace(/<br\s*\/?\s*>/gi, "\n")
      .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  ).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function localIso(parts: DateParts): string | null {
  const date = new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  if (
    date.getFullYear() !== parts.year || date.getMonth() !== parts.month - 1
    || date.getDate() !== parts.day || date.getHours() !== parts.hour
    || date.getMinutes() !== parts.minute
  ) return null;
  return date.toISOString();
}

function compactCalendarDate(value: string): ParsedDate | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasTime = match[4] !== undefined;
  const hour = hasTime ? Number(match[4]) : 9;
  const minute = hasTime ? Number(match[5]) : 0;
  if (match[7]) {
    const date = new Date(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] ?? "00"}Z`);
    return Number.isNaN(date.getTime()) ? null : { iso: date.toISOString(), timeFound: true };
  }
  const iso = localIso({ year, month, day, hour, minute });
  return iso ? { iso, timeFound: hasTime } : null;
}

function urlDate(value: string): ParsedDate | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split("-").map(Number);
    const iso = localIso({ year: year ?? 0, month: month ?? 0, day: day ?? 0, hour: 9, minute: 0 });
    return iso ? { iso, timeFound: false } : null;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return { iso: date.toISOString(), timeFound: /T\d{1,2}:\d{2}|\d{1,2}:\d{2}/.test(trimmed) };
}

function icsSuggestion(input: string, fallback: { title: string; description: string | null }, now: Date): EmailEventSuggestion | null {
  try {
    const parsed = parseCalendarIcs(input, { now, untitled: fallback.title });
    const event = parsed.events[0];
    if (!event) return null;
    return {
      title: event.title,
      description: event.description ?? fallback.description,
      location: event.location,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      source: "ics",
      timeFound: !event.allDay,
    };
  } catch {
    return null;
  }
}

function eventFromLink(
  link: string,
  fallback: { title: string; description: string | null },
  now: Date,
): EmailEventSuggestion | null {
  if (/^data:text\/calendar/i.test(link)) {
    try {
      const comma = link.indexOf(",");
      if (comma < 0) return null;
      const metadata = link.slice(0, comma);
      const payload = link.slice(comma + 1);
      const ics = /;base64/i.test(metadata) ? atob(payload) : decodeURIComponent(payload);
      return icsSuggestion(ics, fallback, now);
    } catch {
      return null;
    }
  }

  let url: URL;
  try {
    url = new URL(decodeEntities(link));
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();

  if (host === "calendar.google.com") {
    const dates = url.searchParams.get("dates");
    const [startRaw, endRaw] = dates?.split("/") ?? [];
    if (!startRaw) return null;
    const start = compactCalendarDate(startRaw);
    if (!start) return null;
    const end = endRaw ? compactCalendarDate(endRaw) : null;
    return {
      title: cleanText(url.searchParams.get("text"), 300) ?? fallback.title,
      description: cleanText(url.searchParams.get("details"), 10000) ?? fallback.description,
      location: cleanText(url.searchParams.get("location"), 500),
      startsAt: start.iso,
      endsAt: end && end.iso > start.iso ? end.iso : null,
      source: "google",
      timeFound: start.timeFound,
    };
  }

  if (["outlook.live.com", "outlook.office.com", "outlook.office365.com"].includes(host)) {
    const startRaw = url.searchParams.get("startdt") ?? url.searchParams.get("start");
    if (!startRaw) return null;
    const start = urlDate(startRaw);
    if (!start) return null;
    const endRaw = url.searchParams.get("enddt") ?? url.searchParams.get("end");
    const end = endRaw ? urlDate(endRaw) : null;
    return {
      title: cleanText(url.searchParams.get("subject"), 300) ?? fallback.title,
      description: cleanText(url.searchParams.get("body"), 10000) ?? fallback.description,
      location: cleanText(url.searchParams.get("location"), 500),
      startsAt: start.iso,
      endsAt: end && end.iso > start.iso ? end.iso : null,
      source: "outlook",
      timeFound: start.timeFound,
    };
  }
  return null;
}

function eventLinks(body: string): string[] {
  const links: string[] = [];
  for (const match of body.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
    if (match[1]) links.push(match[1]);
  }
  for (const match of body.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    links.push(match[0]);
  }
  return [...new Set(links.map((link) => decodeEntities(link).replace(/[),.;!?]+$/g, "")))];
}

function textTime(text: string): { hour: number; minute: number } | null {
  const match = /(?<![\d./-])([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*([ap])\.?m\.?)?(?![\d./-])/i.exec(text);
  if (match) {
    let hour = Number(match[1]);
    const minute = Number(match[2]);
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === "p" && hour < 12) hour += 12;
    if (meridiem === "a" && hour === 12) hour = 0;
    return { hour, minute };
  }
  const wholeHour = /\b(?:alle|at|ore)\s+([01]?\d|2[0-3])(?!\d)/i.exec(text);
  return wholeHour ? { hour: Number(wholeHour[1]), minute: 0 } : null;
}

function textEvent(
  text: string,
  subject: string,
  lang: string,
): EmailEventSuggestion | null {
  let year: number | undefined;
  let month: number | undefined;
  let day: number | undefined;
  let time: { hour: number; minute: number } | null = null;

  const iso = /\b(20\d{2})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(text);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
    if (iso[4] && iso[5]) time = { hour: Number(iso[4]), minute: Number(iso[5]) };
  }

  if (!year) {
    const numeric = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})\b/.exec(text);
    if (numeric) {
      const first = Number(numeric[1]);
      const second = Number(numeric[2]);
      const monthFirst = lang.toLowerCase().startsWith("en") && first <= 12 && second <= 12;
      day = monthFirst ? second : first;
      month = monthFirst ? first : second;
      year = Number(numeric[3]);
      if ((day ?? 0) > 31 || (month ?? 0) > 12) {
        day = second;
        month = first;
      }
    }
  }

  if (!year) {
    const italianFirst = /\b(\d{1,2})\s+([a-zà-ÿ]+)\s+(20\d{2})\b/i.exec(text);
    const englishFirst = /\b([a-z]+)\s+(\d{1,2}),?\s+(20\d{2})\b/i.exec(text);
    if (italianFirst) {
      day = Number(italianFirst[1]);
      month = MONTHS[italianFirst[2]?.toLowerCase() ?? ""];
      year = Number(italianFirst[3]);
    } else if (englishFirst) {
      month = MONTHS[englishFirst[1]?.toLowerCase() ?? ""];
      day = Number(englishFirst[2]);
      year = Number(englishFirst[3]);
    }
  }

  if (!year || !month || !day) return null;
  time ??= textTime(text);
  const startsAt = localIso({ year, month, day, hour: time?.hour ?? 9, minute: time?.minute ?? 0 });
  if (!startsAt) return null;
  const location = /^(?:luogo|location|dove)\s*:\s*(.+)$/im.exec(text)?.[1];
  return {
    title: cleanText(subject, 300) ?? "Evento",
    description: cleanText(text, 10000),
    location: cleanText(location, 500),
    startsAt,
    endsAt: null,
    source: "text",
    timeFound: time !== null,
  };
}

/** Legge localmente data e ora da testo, link di calendario o contenuto iCalendar nell'email. */
export function extractEmailEvent(input: {
  subject: string;
  body: string;
  lang?: string;
  now?: Date;
}): EmailEventSuggestion | null {
  const now = input.now ?? new Date();
  const text = emailBodyText(input.body);
  const fallback = {
    title: cleanText(input.subject, 300) ?? "Evento",
    description: cleanText(text, 10000),
  };

  for (const link of eventLinks(input.body)) {
    const event = eventFromLink(link, fallback, now);
    if (event) return event;
  }

  const icsStart = input.body.indexOf("BEGIN:VCALENDAR");
  if (icsStart >= 0) {
    const event = icsSuggestion(input.body.slice(icsStart), fallback, now);
    if (event) return event;
  }
  return textEvent(text, input.subject, input.lang ?? "it");
}
