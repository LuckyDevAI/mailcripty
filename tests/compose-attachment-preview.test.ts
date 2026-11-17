import { describe, expect, it } from "vitest";
import { attachmentPreviewKind, singleAttachment } from "../src/lib/compose-attachment-preview";

describe("anteprima del singolo allegato", () => {
  it("non mostra un'anteprima senza allegati", () => {
    expect(singleAttachment([])).toBeUndefined();
  });
  it("mostra esattamente l'unico allegato", () => {
    const file = { name: "ricevuta.jpg" };
    expect(singleAttachment([file])).toBe(file);
  });
  it("non mostra l'anteprima quando gli allegati sono due o più", () => {
    expect(singleAttachment(["ricevuta.jpg", "contratto.pdf"])).toBeUndefined();
    expect(singleAttachment(Array.from({ length: 10 }, (_, i) => i))).toBeUndefined();
  });
  it("riconosce le immagini raster", () => {
    for (const type of ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/bmp"]) {
      expect(attachmentPreviewKind(type)).toBe("image");
    }
  });
  it("apre i PDF senza incorporare contenuti attivi nel messaggio", () => {
    expect(attachmentPreviewKind("application/pdf")).toBe("pdf");
  });
  it("tratta HTML e SVG come file da scaricare, non contenuti da eseguire", () => {
    expect(attachmentPreviewKind("text/html")).toBe("file");
    expect(attachmentPreviewKind("image/svg+xml")).toBe("file");
    expect(attachmentPreviewKind("")).toBe("file");
  });
});