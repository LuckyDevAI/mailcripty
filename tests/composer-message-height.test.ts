// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComposerMessageField } from "../src/components/mail/ComposerMessageField";

vi.mock("../src/components/mail/ComposerAttachmentPreview", () => ({
  ComposerAttachmentPreview: () => null,
}));

let root: Root;
let container: HTMLDivElement;
const file = new File(["test"], "test.txt", { type: "text/plain" });

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get").mockReturnValue(40);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function render(files: File[], rows = 7, value = "Testo") {
  await act(async () => root.render(createElement(ComposerMessageField, {
    files, rows, value, onChange: () => {},
  })));
  const textarea = container.querySelector("textarea");
  if (!textarea) throw new Error("Missing textarea");
  return textarea;
}

describe("Altezza del messaggio dopo le anteprime", () => {
  it.each([7, 30])("rimuovendo l'allegato ripristina le %i righe iniziali", async (rows) => {
    const textarea = await render([], rows);
    await render([file], rows);
    expect(textarea.style.height).toBe("40px");
    await render([], rows);
    expect(textarea.style.height).toBe("");
    expect(textarea.rows).toBe(rows);
  });

  it("aggiungendo il secondo allegato ripristina la dimensione iniziale", async () => {
    const textarea = await render([file]);
    expect(textarea.style.height).toBe("40px");
    await render([file, file]);
    expect(textarea.style.height).toBe("");
    expect(textarea.rows).toBe(7);
  });

  it("conserva l'altezza manuale mentre si scrive senza anteprima", async () => {
    const textarea = await render([]);
    textarea.style.height = "720px";
    await render([], 7, "Testo modificato");
    expect(textarea.style.height).toBe("720px");
  });

  it.each([{ files: [] }, { files: [file, file] }])("ripristina l'altezza manuale dopo aggiornamenti e sostituzione dell'allegato: $files.length allegati", async ({ files }) => {
    const textarea = await render([], 30);
    textarea.style.height = "720px";
    await render([file], 30);
    await render([file], 30, "Altro testo");
    await render([new File(["replacement"], "other.txt")], 30, "Altro testo");
    expect(textarea.style.height).toBe("40px");
    await render(files, 30, "Altro testo");
    expect(textarea.style.height).toBe("720px");
    await render(files, 30, "Ancora testo");
    expect(textarea.style.height).toBe("720px");
  });
});