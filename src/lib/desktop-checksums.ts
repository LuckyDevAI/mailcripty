/**
 * Impronte SHA-256 dei pacchetti desktop pubblicati.
 *
 * Sono la verifica di integrità pubblica: finché i binari non hanno un
 * certificato Authenticode di una CA riconosciuta, l'utente può confrontare
 * l'hash del file scaricato con quello mostrato sul sito.
 *
 * Windows : certutil -hashfile MailCripty-Windows-Installer.zip SHA256
 * macOS   : shasum -a 256 MailCripty-macOS.zip
 * Linux   : sha256sum MailCripty-linux.tar.gz
 *
 * Aggiornare a ogni rilascio insieme a src/routes/api/public/desktop-version.ts.
 */
// Deve coincidere con la versione firmata nei pacchetti pubblicati
// (firma Ed25519 su `${version}|${platform}|${sha256}`). Cambiarla solo
// insieme a nuovi pacchetti, hash e firme.
export const DESKTOP_VERSION = "1.0.2";

export const DESKTOP_CHECKSUMS = {
  win32: "7792f871bb31a507f548a8280247c2848b754b9d686134fd03e075c0087aa35b",
  darwin: "1d5c50be182da7317b084844492049e3122ec2b3cd6b72ae6d0d90af94c911e6",
  linux: "bfc443950474f6f3b4c9ff9faaab3c952c3c046f26b2f238b51e8fff9c867290",
} as const;

export type DesktopPlatform = keyof typeof DESKTOP_CHECKSUMS;

export const DESKTOP_HASH_COMMANDS: Record<DesktopPlatform, string> = {
  win32: "certutil -hashfile <file> SHA256",
  darwin: "shasum -a 256 <file>",
  linux: "sha256sum <file>",
};
