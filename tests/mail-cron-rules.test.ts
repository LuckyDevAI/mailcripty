import { describe, expect, it } from "vitest";
import {
  autoreplySince,
  DEFAULT_CALENDAR_REMINDER_MINUTES,
  eventReminderToSend,
  holdNeedsNotice,
  normalizeCalendarReminderOffsets,
  pendingEventReminderOffsets,
  scheduledHoldLabel,
  scheduledHoldReason,
  SCHEDULED_HOLD_TEXT,
  reminderDue,
  reminderLookaheadMinutes,
  storageCheckDue,
} from "../src/lib/mail-cron-rules";

const at = (iso: string) => new Date(iso).getTime();

describe("regole di tempo del job della posta", () => {
  it("di giorno il promemoria parte solo quando è arrivato il suo orario", () => {
    const start = "2026-12-12T15:00:00Z";
    expect(reminderDue(start, 30, at("2026-12-12T14:29:00Z"), 0)).toBe(false);
    expect(reminderDue(start, 30, at("2026-12-12T14:30:00Z"), 0)).toBe(true);
  });

  it("l'ultimo giro serale anticipa i promemoria che cadrebbero nella pausa notturna", () => {
    // 23:02 ora italiana = 22:02 UTC; evento alle 08:00 italiane con promemoria di 30 minuti.
    const now = at("2026-12-12T22:02:00Z");
    expect(reminderDue("2026-12-13T07:00:00Z", 30, now, 630)).toBe(true);
    // Un promemoria delle 10:00 italiane resta al mattino.
    expect(reminderDue("2026-12-13T09:30:00Z", 30, now, 630)).toBe(false);
  });

  it("accetta solo anticipi numerici e li limita a 12 ore", () => {
    expect(reminderLookaheadMinutes({ reminderLookaheadMinutes: 630 })).toBe(630);
    expect(reminderLookaheadMinutes({ reminderLookaheadMinutes: 5000 })).toBe(720);
    expect(reminderLookaheadMinutes({ reminderLookaheadMinutes: "630" })).toBe(0);
    expect(reminderLookaheadMinutes({})).toBe(0);
    expect(reminderLookaheadMinutes(null)).toBe(0);
  });

  it("la risposta automatica copre i messaggi arrivati durante la pausa notturna", () => {
    const now = at("2026-12-13T08:12:00Z");
    expect(autoreplySince(now, null)).toBe("2026-12-12T20:12:00.000Z");
    // Mai prima dell'attivazione della risposta automatica.
    expect(autoreplySince(now, "2026-12-13T06:00:00Z")).toBe("2026-12-13T06:00:00.000Z");
    expect(autoreplySince(now, "2026-12-01T00:00:00Z")).toBe("2026-12-12T20:12:00.000Z");
  });

  it("l'avviso spazio si controlla al primo giro di ogni ora", () => {
    expect(storageCheckDue(new Date("2026-12-12T10:02:07Z"))).toBe(true);
    expect(storageCheckDue(new Date("2026-12-12T10:12:07Z"))).toBe(false);
  });
});

describe("invii programmati in sospeso", () => {
  const free = { authorBlocked: false, recipientBlocked: false, external: false, externalPaused: false };
  it("senza blocchi il messaggio parte", () => {
    expect(scheduledHoldReason(free)).toBeNull();
    expect(scheduledHoldReason({ ...free, external: true })).toBeNull();
  });
  it("account dell'autore sospeso: resta in attesa con il motivo, prima di ogni altro", () => {
    expect(scheduledHoldReason({ authorBlocked: true, recipientBlocked: true, external: true, externalPaused: true })).toBe("account_suspended");
  });
  it("destinatario interno non disponibile: in attesa con motivo proprio", () => {
    expect(scheduledHoldReason({ ...free, recipientBlocked: true })).toBe("recipient_unavailable");
  });
  it("invio esterno in pausa: ferma solo i messaggi verso l'esterno", () => {
    expect(scheduledHoldReason({ ...free, external: true, externalPaused: true })).toBe("external_paused");
    expect(scheduledHoldReason({ ...free, external: false, externalPaused: true })).toBeNull();
  });
  it("l'autore è avvisato una volta per motivo, non a ogni giro", () => {
    expect(holdNeedsNotice(null, "external_paused")).toBe(true);
    expect(holdNeedsNotice("external_paused", "external_paused")).toBe(false);
    expect(holdNeedsNotice("external_paused", "account_suspended")).toBe(true);
  });
  it("ogni motivo ha un testo visibile all'autore", () => {
    for (const reason of Object.keys(SCHEDULED_HOLD_TEXT)) expect(scheduledHoldLabel(reason)).toBeTruthy();
    expect(scheduledHoldLabel(null)).toBeNull();
    expect(scheduledHoldLabel("altro")).toBeNull();
  });
});


describe("promemoria multipli del calendario", () => {
  const base = {
    reminder_minutes: null,
    reminder_sent_at: null,
    reminder_offsets_minutes: [...DEFAULT_CALENDAR_REMINDER_MINUTES],
    reminder_sent_offsets_minutes: [] as number[],
  };

  it("pre-seleziona tre giorni, un giorno e tre ore", () => {
    expect(DEFAULT_CALENDAR_REMINDER_MINUTES).toEqual([4320, 1440, 180]);
    expect(pendingEventReminderOffsets(base)).toEqual([4320, 1440, 180]);
  });

  it("non ripete un avviso già inviato e lascia attivi gli altri", () => {
    expect(pendingEventReminderOffsets({ ...base, reminder_sent_offsets_minutes: [1440] })).toEqual([4320, 180]);
    expect(pendingEventReminderOffsets({ ...base, reminder_sent_offsets_minutes: [4320, 1440, 180] })).toEqual([]);
  });

  it("mantiene il promemoria singolo degli eventi precedenti", () => {
    const legacy = { reminder_minutes: 30, reminder_sent_at: null, reminder_offsets_minutes: null, reminder_sent_offsets_minutes: [] };
    expect(pendingEventReminderOffsets(legacy)).toEqual([30]);
    expect(pendingEventReminderOffsets({ ...legacy, reminder_sent_at: "2026-12-29T10:00:00Z" })).toEqual([]);
  });

  it("un evento creato per domani invia un solo avviso, non anche quello dei tre giorni", () => {
    const start = "2026-12-31T10:00:00Z";
    const now = at("2026-12-30T12:00:00Z"); // mancano 22 ore
    expect(eventReminderToSend([4320, 1440, 180], start, now, 0)).toEqual({ send: 1440, settle: [4320, 1440] });
  });

  it("un evento di oggi fra due ore invia un solo avviso", () => {
    const start = "2026-12-30T14:00:00Z";
    const now = at("2026-12-30T12:00:00Z");
    expect(eventReminderToSend([4320, 1440, 180], start, now, 0)).toEqual({ send: 180, settle: [4320, 1440, 180] });
  });

  it("nessun avviso prima del suo orario", () => {
    const start = "2027-01-10T10:00:00Z";
    expect(eventReminderToSend([4320, 1440, 180], start, at("2026-12-30T12:00:00Z"), 0)).toEqual({ send: null, settle: [] });
  });

  it("deduplica e ordina gli anticipi", () => {
    expect(normalizeCalendarReminderOffsets([180, 4320, 180, 1440])).toEqual([4320, 1440, 180]);
  });
});
