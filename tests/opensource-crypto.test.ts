import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Se fallisce: `bun run opensource:crypto`, poi pubblicare la cartella nel repository del modulo.
it.each(["crypto.ts", "hybrid-kem.ts", "chat-crypto.ts", "kdf.worker.ts"])("la copia pubblica di %s è quella usata dall'app", (file) => {
  expect(readFileSync(`opensource/mailcripty-crypto/${file}`, "utf8")).toBe(readFileSync(`src/lib/${file}`, "utf8"));
});
