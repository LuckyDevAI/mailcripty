import { describe, expect, it } from "vitest";
import { extractEmailEvent } from "../src/lib/email-event";

const NOW = new Date("2026-12-29T12:00:00.000Z");

describe("lettura appuntamenti dalle email", () => {
  it("legge data, ora e luogo da un testo italiano", () => {
    const event = extractEmailEvent({
      subject: "Revisione contratto",
      body: "Data: 20/01/2027\nOra: 15:30\nLuogo: Studio Milano\nPorta i documenti.",
      now: NOW,
    });
    expect(event).toMatchObject({
      title: "Revisione contratto",
      location: "Studio Milano",
      source: "text",
      timeFound: true,
    });
    expect(event?.startsAt).toBe(new Date(2027, 0, 20, 15, 30).toISOString());
  });

  it("legge un link Google Calendar senza aprire il servizio", () => {
    const event = extractEmailEvent({
      subject: "Oggetto email",
      body: '<a href="https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=Videochiamata&amp;dates=20270120T143000Z/20270120T153000Z&amp;location=Online">Aggiungi</a>',
      now: NOW,
    });
    expect(event).toMatchObject({
      title: "Videochiamata",
      location: "Online",
      startsAt: "2027-01-20T14:30:00.000Z",
      endsAt: "2027-01-20T15:30:00.000Z",
      source: "google",
      timeFound: true,
    });
  });

  it("legge un link Outlook Calendar", () => {
    const event = extractEmailEvent({
      subject: "Oggetto email",
      body: "https://outlook.live.com/calendar/0/deeplink/compose?subject=Call&startdt=2027-01-20T15%3A30%3A00Z&enddt=2027-01-20T16%3A00%3A00Z",
      now: NOW,
    });
    expect(event).toMatchObject({
      title: "Call",
      startsAt: "2027-01-20T15:30:00.000Z",
      endsAt: "2027-01-20T16:00:00.000Z",
      source: "outlook",
    });
  });

  it("legge un contenuto iCalendar incorporato", () => {
    const event = extractEmailEvent({
      subject: "Invito",
      body: "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:one@example.test\r\nDTSTART:20270120T143000Z\r\nSUMMARY:Evento ICS\r\nEND:VEVENT\r\nEND:VCALENDAR",
      now: NOW,
    });
    expect(event).toMatchObject({ title: "Evento ICS", source: "ics", timeFound: true });
    expect(event?.startsAt).toBe("2027-01-20T14:30:00.000Z");
  });

  it("segnala l'ora da controllare quando trova solo la data", () => {
    const event = extractEmailEvent({ subject: "Scadenza", body: "Il 20 gennaio 2027.", now: NOW });
    expect(event?.timeFound).toBe(false);
    expect(event?.startsAt).toBe(new Date(2027, 0, 20, 9, 0).toISOString());
  });

  it("non inventa un appuntamento quando manca la data", () => {
    expect(extractEmailEvent({ subject: "Benvenuto", body: "Grazie per la registrazione.", now: NOW })).toBeNull();
  });
});
