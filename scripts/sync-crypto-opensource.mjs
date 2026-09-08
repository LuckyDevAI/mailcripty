#!/usr/bin/env node
/**
 * Aggiorna la copia pubblicabile del modulo crittografico.
 * Uso: bun run opensource:crypto
 */
import { copyFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const src = resolve("src/lib/crypto.ts");
const dest = resolve("opensource/mailcripty-crypto/crypto.ts");

copyFileSync(src, dest);
const hash = createHash("sha256").update(readFileSync(dest)).digest("hex");

console.log("Copia aggiornata:", dest);
console.log("SHA-256:", hash);
console.log("Pubblica questa cartella nel repository GitHub del modulo crittografico.");
