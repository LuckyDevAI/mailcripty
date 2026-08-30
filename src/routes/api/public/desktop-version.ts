import { createFileRoute } from "@tanstack/react-router";
import winAsset from "@/assets/desktop-win.zip.asset.json";
import macAsset from "@/assets/desktop-mac.zip.asset.json";
import linuxAsset from "@/assets/desktop-linux.tar.gz.asset.json";

// Versione corrente del guscio desktop MailCripty.
// Incrementare a ogni nuovo pacchetto pubblicato.
const DESKTOP_VERSION = "1.0.0";
const SITE = "https://mailcripty.lovable.app";

export const Route = createFileRoute("/api/public/desktop-version")({
  server: {
    handlers: {
      GET: async () =>
        new Response(
          JSON.stringify({
            version: DESKTOP_VERSION,
            notes: "Aggiornamento del guscio desktop MailCripty.",
            downloads: {
              win32: SITE + winAsset.url,
              darwin: SITE + macAsset.url,
              linux: SITE + linuxAsset.url,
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
