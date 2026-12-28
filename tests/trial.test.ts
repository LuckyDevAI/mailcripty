import { describe, expect, it } from "vitest";
import { TRIAL_DAYS, TRIAL_REMINDER_DAY, TRIAL_QUOTA_LABEL, shouldSendTrialReminder } from "../src/lib/trial";
import { PLANS } from "../src/lib/plans";

const DAY = 86400000;
const start = new Date("2026-11-06T12:00:00Z");
const end = new Date(start.getTime() + 30 * DAY);

describe("prova gratuita", () => {
  it("dura 30 giorni", () => expect(TRIAL_DAYS).toBe(30));
  it("ha 10 GB", () => {
    expect(TRIAL_QUOTA_LABEL).toBe("10 GB");
    expect(PLANS.free.quotaLabel).toBe("10 GB");
    expect(PLANS.free.quotaBytes).toBe(10 * 1024 ** 3);
  });
  it("promemoria al 20° giorno", () => {
    expect(TRIAL_REMINDER_DAY).toBe(20);
    expect(shouldSendTrialReminder(end, new Date(start.getTime() + 19 * DAY))).toBe(false);
    expect(shouldSendTrialReminder(end, new Date(start.getTime() + 20 * DAY))).toBe(true);
    expect(shouldSendTrialReminder(end, new Date(end.getTime() + DAY))).toBe(false);
  });
});
