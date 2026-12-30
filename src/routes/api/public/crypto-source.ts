import { createFileRoute } from "@tanstack/react-router";
import { CRYPTO_SOURCES } from "@/lib/crypto-sources";

/**
 * Sorgente pubblica del modulo crittografico del client MAILCRIPTY, un file alla volta
 * (`?file=hybrid-kem.ts`, predefinito `crypto.ts`). Sono i file usati in produzione.
 */
export const Route = createFileRoute("/api/public/crypto-source")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const file = new URL(request.url).searchParams.get("file") ?? "crypto.ts";
        const found = CRYPTO_SOURCES.find((s) => s.file === file);
        if (!found) return new Response("File non trovato", { status: 404 });
        return new Response(found.source, {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=300",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});
