import { createFileRoute } from "@tanstack/react-router";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";

// Versione corrente del guscio desktop MailCripty.
// Incrementare a ogni nuovo pacchetto pubblicato, ricalcolando
// sha256 e firma Ed25519 di ogni pacchetto.
const DESKTOP_VERSION = "1.0.0";
const SITE = "https://mailcripty.lovable.app";

// Chiave pubblica Ed25519 (SPKI, base64) usata dall'app desktop
// per verificare la firma del manifest di aggiornamento.
const UPDATE_PUBLIC_KEY =
  "MCowBQYDK2VwAyEADTf5hXiVE8HR9l4J1ezmIpco4pbWxcQ+bztaMHhDxSI=";

// Firma calcolata su `${version}|${platform}|${sha256}`
const PACKAGES = {
  win32: {
    url: SITE + winAsset.url,
    size: winAsset.size,
    sha256: "203adefae6983dc237ae61f51bf26e1075964035eaf7d3df123ce7b493ac637b",
    signature:
      "Qs9q2jSpwpVjC259HePhxYb1WA1S6LQTZanYBkfoVxbr3gRW83joKnoYK/748fGKX+8Dzi7Q4vyRmnFOTfb3Cw==",
  },
  darwin: {
    url: SITE + macAsset.url,
    size: macAsset.size,
    sha256: "1d5c50be182da7317b084844492049e3122ec2b3cd6b72ae6d0d90af94c911e6",
    signature:
      "M+Gomsj69XNw9RxoQLt6H1u5EEj5/yNoWeoBh4Il5uxnA79ZVy+Rr+5Sso8wPN6NfwNktNBJ8s6RBkcQhlLqAA==",
  },
  linux: {
    url: SITE + linuxAsset.url,
    size: linuxAsset.size,
    sha256: "bfc443950474f6f3b4c9ff9faaab3c952c3c046f26b2f238b51e8fff9c867290",
    signature:
      "0TzhHIJaG1YwiSEXiIHQPSicEGIaM0btc4UW1J5C/8WR4Q6zsej6C95XZ14QSIxLwsb51CEssNSz+lKW/44vCg==",
  },
} as const;

export const Route = createFileRoute("/api/public/desktop-version")({
  server: {
    handlers: {
      GET: async () =>
        new Response(
          JSON.stringify({
            version: DESKTOP_VERSION,
            notes: "Aggiornamento del guscio desktop MailCripty.",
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
