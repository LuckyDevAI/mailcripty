#!/usr/bin/env node
/**
 * Genera le icone dell'app e gli asset richiesti dal Microsoft Store (MSIX).
 *
 *   node scripts/make-store-assets.mjs
 *
 * Sorgente: public/favicon.png (logo MailCripty).
 * Output (fuori dal controllo di versione, cartella build/):
 *   build/icon.png                 512x512  (macOS/Linux/electron-builder)
 *   build/icon.ico                 multi-size (Windows)
 *   build/appx/Square44x44Logo.png
 *   build/appx/Square150x150Logo.png
 *   build/appx/StoreLogo.png       50x50
 *   build/appx/Wide310x150Logo.png
 *   build/appx/BadgeLogo.png       24x24
 *
 * ImageMagick viene usato da PATH oppure via `nix run nixpkgs#imagemagick`.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const src = join(root, "public", "favicon.png");
const buildDir = join(root, "build");
const appxDir = join(buildDir, "appx");

if (!existsSync(src)) {
  console.error(`[store-assets] Sorgente mancante: ${src}`);
  process.exit(1);
}

mkdirSync(appxDir, { recursive: true });

let magick = null;
function convert(args) {
  if (magick === null) {
    try {
      execFileSync("magick", ["-version"], { stdio: "ignore" });
      magick = "magick";
    } catch {
      try {
        execFileSync("convert", ["-version"], { stdio: "ignore" });
        magick = "convert";
      } catch {
        magick = "nix";
      }
    }
  }
  if (magick === "magick" || magick === "convert") {
    execFileSync(magick, args, { stdio: "inherit" });
  } else {
    execFileSync("nix", ["run", "nixpkgs#imagemagick", "--", "magick", ...args], {
      stdio: "inherit",
    });
  }
}

/** Ridimensiona mantenendo le proporzioni e centra su tela trasparente. */
function fit(out, w, h) {
  convert([
    src,
    "-resize",
    `${w}x${h}`,
    "-background",
    "none",
    "-gravity",
    "center",
    "-extent",
    `${w}x${h}`,
    out,
  ]);
}

fit(join(buildDir, "icon.png"), 512, 512);
convert([src, "-define", "icon:auto-resize=256,128,64,48,32,16", join(buildDir, "icon.ico")]);

fit(join(appxDir, "Square44x44Logo.png"), 44, 44);
fit(join(appxDir, "Square150x150Logo.png"), 150, 150);
fit(join(appxDir, "StoreLogo.png"), 50, 50);
fit(join(appxDir, "Wide310x150Logo.png"), 310, 150);
fit(join(appxDir, "BadgeLogo.png"), 24, 24);

console.log("[store-assets] Icone e asset MSIX generati in build/ e build/appx/");
