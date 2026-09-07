import { createFileRoute } from "@tanstack/react-router";
import cryptoSource from "@/lib/crypto.ts?raw";

/**
 * Sorgente pubblica del modulo crittografico del client MAILCRIPTY.
 * Servito direttamente dal file usato in produzione: non può divergere.
 */
export const Route = createFileRoute("/api/public/crypto-source")({
  server: {
    handlers: {
      GET: () =>
        new Response(cryptoSource, {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=300",
            "access-control-allow-origin": "*",
          },
        }),
    },
  },
});
