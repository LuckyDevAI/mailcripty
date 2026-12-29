import { describe, expect, it } from "vitest";
import { applyRules, rulesForOwnedFolders, type MailRule } from "../src/lib/mail-rules";

const base: MailRule = {
  id: "r", name: "", enabled: true, from_contains: "", to_contains: "", subject_contains: "",
  body_contains: "", has_attachments: false, action: "archive", folder_id: null,
  mark_read: false, star: false, never_spam: false,
};
const mail = { from: "noreply-dmarc@google.com", to: "me@mailcripty.com", subject: "Report domain: x", body: "Fattura n. 12", hasAttachments: true };

describe("regole automatiche", () => {
  it("non sposta la posta nelle cartelle altrui, ma conserva le altre azioni", () => {
    const rule = { ...base, from_contains: "google.com", action: "folder" as const, folder_id: "foreign", mark_read: true };
    expect(applyRules(rulesForOwnedFolders([rule], new Set(["own"])), mail)).toMatchObject({ folderId: null, markRead: true });
  });
  it("conserva gli spostamenti nelle cartelle del titolare", () => {
    const rule = { ...base, from_contains: "google.com", action: "folder" as const, folder_id: "own" };
    expect(applyRules(rulesForOwnedFolders([rule], new Set(["own"])), mail)?.folderId).toBe("own");
  });
  it("mittente contiene -> archivia", () => {
    expect(applyRules([{ ...base, from_contains: "google.com" }], mail)?.archived).toBe(true);
  });
  it("oggetto contiene -> cestino", () => {
    expect(applyRules([{ ...base, subject_contains: "report", action: "trash" }], mail)?.trashed).toBe(true);
  });
  it("testo contiene -> cartella", () => {
    expect(applyRules([{ ...base, body_contains: "fattura", action: "folder", folder_id: "f1" }], mail)?.folderId).toBe("f1");
  });
  it("tutte le condizioni devono valere", () => {
    expect(applyRules([{ ...base, from_contains: "google.com", subject_contains: "newsletter" }], mail)).toBeNull();
  });
  it("regola senza condizioni o disattivata non agisce", () => {
    expect(applyRules([base], mail)).toBeNull();
    expect(applyRules([{ ...base, enabled: false, from_contains: "google" }], mail)).toBeNull();
  });
});
