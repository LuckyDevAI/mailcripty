// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({
  getSession: vi.fn(),
  maybeSingle: vi.fn(),
  upsert: vi.fn(async () => ({ error: null })),
}));

vi.mock("../src/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: database.getSession },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: database.maybeSingle }) }),
      upsert: database.upsert,
    }),
  },
}));

import { saveConsentToAccount, saveEditionToAccount, syncAccountPreferences } from "../src/lib/account-preferences";
import { readChoice, saveChoices, storedAnswerWithTime } from "../src/lib/consent";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  Object.defineProperty(navigator, "globalPrivacyControl", { value: false, configurable: true });
  database.getSession.mockResolvedValue({ data: { session: { user: { id: "test-account" } } } });
  database.maybeSingle.mockResolvedValue({ data: null, error: null });
});

describe("Preferenze dispositivo e account", () => {
  it("dopo il login conserva nell'account il rifiuto dato prima sul dispositivo", async () => {
    const at = Date.now();
    saveChoices({ analytics: "denied" }, at);
    await syncAccountPreferences(vi.fn(), null);
    await vi.waitFor(() => expect(database.upsert).toHaveBeenCalledWith({ user_id: "test-account", analytics_consent: "denied", analytics_consent_at: new Date(at).toISOString() }, { onConflict: "user_id" }));
  });
  it("la scelta europea dell'account prevale sull'internazionale del dispositivo", async () => {
    database.maybeSingle.mockResolvedValue({ data: { preferred_edition: "european" }, error: null });
    const apply = vi.fn();
    await syncAccountPreferences(apply, "international");
    expect(apply).toHaveBeenCalledWith("european");
    expect(database.upsert).not.toHaveBeenCalled();
  });
  it("salva l'edizione scelta dopo il login sullo stesso account", async () => {
    saveEditionToAccount("international");
    await vi.waitFor(() => expect(database.upsert).toHaveBeenCalledWith({ user_id: "test-account", preferred_edition: "international" }, { onConflict: "user_id" }));
  });
  it("ripristina su un altro dispositivo un rifiuto più recente dell'account", async () => {
    const at = Date.now();
    saveChoices({ analytics: "granted" }, at - 5000);
    database.maybeSingle.mockResolvedValue({ data: { analytics_consent: "denied", analytics_consent_at: new Date(at).toISOString() }, error: null });
    await syncAccountPreferences(vi.fn(), null);
    expect(readChoice("analytics")).toBe("denied");
    expect(storedAnswerWithTime("analytics")).toEqual({ choice: "denied", at });
  });
  it("un rifiuto più recente del dispositivo non viene sostituito dall'accettazione nell'account", async () => {
    const at = Date.now();
    saveChoices({ analytics: "denied" }, at);
    database.maybeSingle.mockResolvedValue({ data: { analytics_consent: "granted", analytics_consent_at: new Date(at - 5000).toISOString() }, error: null });
    await syncAccountPreferences(vi.fn(), null);
    expect(readChoice("analytics")).toBe("denied");
    await vi.waitFor(() => expect(database.upsert).toHaveBeenCalledWith({ user_id: "test-account", analytics_consent: "denied", analytics_consent_at: new Date(at).toISOString() }, { onConflict: "user_id" }));
  });
  it("prima del login conserva solo il dispositivo e non scrive nell'account", async () => {
    database.getSession.mockResolvedValue({ data: { session: null } });
    saveChoices({ analytics: "denied" });
    saveConsentToAccount();
    await syncAccountPreferences(vi.fn(), "european");
    expect(database.upsert).not.toHaveBeenCalled();
    expect(readChoice("analytics")).toBe("denied");
  });
});