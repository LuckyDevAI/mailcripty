import { createFileRoute } from "@tanstack/react-router";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";

// Versione corrente del guscio desktop MailCripty.
// Incrementare a ogni nuovo pacchetto pubblicato, ricalcolando
// sha256 e firma Ed25519 di ogni pacchetto.
const DESKTOP_VERSION = "1.0.1";
const SITE = "https://mailcripty.lovable.app";

// Chiave pubblica Ed25519 (SPKI, base64) usata dall'app desktop
// per verificare la firma del manifest di aggiornamento.
const UPDATE_PUBLIC_KEY =
  "MCowBQYDK2VwAyEABbwabdej3HTWs8V8BDF3H7JxICUQtEV1f7lbMcePX4E=";

// Firma calcolata su `${version}|${platform}|${sha256}`
const PACKAGES = {
  win32: {
    url: SITE + winAsset.url,
    size: winAsset.size,
    sha256: "9ef1ef4853103a45e322de4bc5246bdfe2bea69b6ccae74690298ddb34fa0e67",
    signature:
      "hVEJkK0tOhQ4CUiFb4b8+pF7gf3vQ8WcWHyW/jrvveXdj+nN93CSB9LpSqQbFsTqH7iB9O+/p9CZRvpIbJpfCQ==",
  },
  darwin: {
    url: SITE + macAsset.url,
    size: macAsset.size,
    sha256: "1d5c50be182da7317b084844492049e3122ec2b3cd6b72ae6d0d90af94c911e6",
    signature:
      "rBWa/VYHkXOWiAL+7oJhLNWCedn6Nx6a1omaTkT4aDU1HZjUYlMD/MyKHMZG2xmxg8OXke1nDnkzQ8Qm2OCGBg==",
  },
  linux: {
    url: SITE + linuxAsset.url,
    size: linuxAsset.size,
    sha256: "bfc443950474f6f3b4c9ff9faaab3c952c3c046f26b2f238b51e8fff9c867290",
    signature:
      "mjNbhcTo9Err1Ye2xldybkH2D2UOtUyv0bncZxuPGXkw1jznoKOHnOm6/JhhfhMNhdCIzVgj1IcADIKyxOk8CA==",
  },
} as const;

export const Route = createFileRoute("/api/public/desktop-version")({
  server: {
    handlers: {
      GET: async () =>
        new Response(
          JSON.stringify({
            version: DESKTOP_VERSION,
            notes: "Icona MailCripty su barra delle applicazioni e finestra (Windows).",
            signatureAlgorithm: "ed25519",
            publicKey: UPDATE_PUBLIC_KEY,
            packages: PACKAGES,
            downloads: {
              win32: PACKAGES.win32.url,
              darwin: PACKAGES.darwin.url,
              linux: PACKAGES.linux.url,
            },
          }),
          {
            headers: {
              "content-type": "application/json",
              "cache-control": "public, max-age=300",
              "access-control-allow-origin": "*",
            },
          },
        ),
    },
  },
});
