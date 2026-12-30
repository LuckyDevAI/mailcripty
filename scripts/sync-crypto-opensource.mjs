#!/usr/bin/env node
/**
 * Aggiorna la copia pubblicabile del modulo crittografico: gli stessi file usati dall'app.
 * Uso: bun run opensource:crypto
 */
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const FILES = ["crypto.ts", "hybrid-kem.ts", "chat-crypto.ts", "kdf.worker.ts"];
const dest = resolve("opensource/mailcripty-crypto");
const app = JSON.parse(readFileSync("package.json", "utf8"));

const sums = FILES.map((file) => {
  copyFileSync(resolve("src/lib", file), resolve(dest, file));
  return `${createHash("sha256").update(readFileSync(resolve(dest, file))).digest("hex")}  ${file}`;
});
writeFileSync(resolve(dest, "SHA256SUMS"), sums.join("\n") + "\n");
writeFileSync(
  resolve(dest, "package.json"),
  JSON.stringify(
    {
      name: "mailcripty-crypto",
      description: "Modulo crittografico del client MAILCRIPTY",
      license: "MIT",
      private: true,
      type: "module",
      dependencies: {
        "@noble/post-quantum": app.dependencies["@noble/post-quantum"],
        "hash-wasm": app.dependencies["hash-wasm"],
      },
    },
    null,
    2,
  ) + "\n",
);
console.log(sums.join("\n"));
console.log("Pubblica la cartella opensource/mailcripty-crypto nel repository GitHub del modulo.");
