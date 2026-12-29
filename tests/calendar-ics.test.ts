import { describe, expect, it } from "vitest";
import {
  CalendarImportError,
  MAX_CALENDAR_EXPANDED_EVENTS,
  exportCalendarIcs,
  parseCalendarIcs,
  partitionCalendarDuplicates,
  type CalendarEventRecord,
} from "../src/lib/calendar-ics";

const NOW = new Date("2026-12-19T12:00:00.000Z");
const wrapper = (events: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//EN\r\n${events}\r\nEND:VCALENDAR\r\n`;

describe("importazione ed esportazione iCalendar", () => {
  it("importa testo ripiegato, caratteri speciali, giorno intero e promemoria", () => {
    const result = parseCalendarIcs(wrapper(`BEGIN:VEVENT\r\nUID:one@example.test\r\nDTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261225\r\nSUMMARY:Cena\\, Natale\r\nDESCRIPTION:Prima riga\\nSeconda riga con testo molto lungo che viene\r\n  ripiegato dal calendario\r\nLOCATION:Milano\\; Italia\r\nBEGIN:VALARM\r\nTRIGGER:-PT30M\r\nACTION:DISPLAY\r\nEND:VALARM\r\nEND:VEVENT`), { now: NOW, untitled: "Senza titolo" });
    expect(result.skipped).toBe(0);
    expect(result.events).toHaveLength(1);
    expect(result.events[0]).toMatchObject({
      title: "Cena, Natale",
      description: "Prima riga\nSeconda riga con testo molto lungo che viene ripiegato dal calendario",
      location: "Milano; Italia",
      startsAt: "2026-12-24T00:00:00.000Z",
      endsAt: "2026-12-25T00:00:00.000Z",
      allDay: true,
      reminderMinutes: 30,
      sourceUid: "one@example.test",
    });
  });

  it("espande le ripetizioni solo nei dodici mesi successivi", () => {
    const result = parseCalendarIcs(wrapper(`BEGIN:VEVENT\r\nUID:weekly@example.test\r\nDTSTART:20200106T090000Z\r\nDTEND:20200106T100000Z\r\nRRULE:FREQ=WEEKLY;BYDAY=MO\r\nSUMMARY:Riunione\r\nEND:VEVENT`), { now: NOW });
    expect(result.events.length).toBeGreaterThan(50);
    expect(result.events.length).toBeLessThan(55);
    expect(result.events[0]?.startsAt).toBe("2026-12-21T09:00:00.000Z");
    expect(result.events.at(-1)!.startsAt <= "2027-12-19T23:59:59.000Z").toBe(true);
    expect(new Set(result.events.map((event) => event.sourceUid)).size).toBe(result.events.length);
  });

  it("non assegna promemoria agli eventi passati", () => {
    const result = parseCalendarIcs(wrapper(`BEGIN:VEVENT\r\nUID:past@example.test\r\nDTSTART:20261201T090000Z\r\nSUMMARY:Passato\r\nBEGIN:VALARM\r\nTRIGGER:-PT10M\r\nEND:VALARM\r\nEND:VEVENT`), { now: NOW });
    expect(result.events[0]?.reminderMinutes).toBeNull();
  });

  it("esporta e reimporta eventi senza perdere contenuti o creare duplicati", () => {
    const original: CalendarEventRecord = {
      id: "11111111-1111-1111-1111-111111111111",
      title: "Titolo, con; caratteri",
      description: "Riga uno\nRiga due",
      location: "Ufficio",
      startsAt: "2026-12-20T09:00:00.000Z",
      endsAt: "2026-12-20T10:00:00.000Z",
      allDay: false,
      reminderMinutes: 15,
      sourceUid: "stable@example.test",
    };
    const exported = exportCalendarIcs([original], NOW);
    expect(exported).toContain("BEGIN:VCALENDAR");
    expect(exported).toContain("UID:stable@example.test");
    const imported = parseCalendarIcs(exported, { now: NOW });
    expect(imported.events[0]).toMatchObject({
      title: original.title,
      description: original.description,
      location: original.location,
      startsAt: original.startsAt,
      endsAt: original.endsAt,
      reminderMinutes: 15,
      sourceUid: original.sourceUid,
    });
    expect(partitionCalendarDuplicates(imported.events, [original])).toEqual({ fresh: [], duplicates: 1 });
  });

  it("esporta tutti i promemoria multipli di un evento", () => {
    const exported = exportCalendarIcs([{
      id: "22222222-2222-2222-2222-222222222222",
      title: "Appuntamento",
      description: null,
      location: null,
      startsAt: "2027-01-20T09:00:00.000Z",
      endsAt: null,
      allDay: false,
      reminderMinutes: null,
      reminderMinutesList: [4320, 1440, 180],
      sourceUid: null,
    }], NOW);
    expect(exported.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(exported).toContain("TRIGGER:-P3D");
    expect(exported).toContain("TRIGGER:-P1D");
    expect(exported).toContain("TRIGGER:-PT3H");
  });

  it("riconosce un duplicato anche senza identificativo esterno", () => {
    const event = { title: "Stesso", startsAt: "2026-12-20T09:00:00.000Z", endsAt: null, allDay: false };
    expect(partitionCalendarDuplicates([{ ...event, sourceUid: null }], [{ ...event, sourceUid: null }]).duplicates).toBe(1);
  });

  it("rifiuta un file non valido", () => {
    expect(() => parseCalendarIcs("not a calendar")).toThrow(CalendarImportError);
  });

  it("ha un limite finito per le ripetizioni molto frequenti", () => {
    expect(MAX_CALENDAR_EXPANDED_EVENTS).toBe(5000);
    const minutely = wrapper(`BEGIN:VEVENT\r\nUID:minutely@example.test\r\nDTSTART:20261219T120000Z\r\nRRULE:FREQ=MINUTELY\r\nSUMMARY:Troppo frequente\r\nEND:VEVENT`);
    expect(() => parseCalendarIcs(minutely, { now: NOW })).toThrow(CalendarImportError);
  });
});
