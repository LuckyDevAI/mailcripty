import { describe, expect, it } from "vitest";
import {
  autoreplySince,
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
