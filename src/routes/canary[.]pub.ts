import { createFileRoute } from "@tanstack/react-router";
import { CANARY_PUBLIC_KEY, publicKeyPem } from "@/lib/warrant-canary";

export const Route = createFileRoute("/canary.pub")({
  server: {
    handlers: {
      GET: () =>
        CANARY_PUBLIC_KEY
          ? new Response(publicKeyPem(CANARY_PUBLIC_KEY), {
              headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" },
            })
          : new Response("Chiave pubblica non ancora pubblicata\n", {
              status: 404,
              headers: { "content-type": "text/plain; charset=utf-8" },
            }),
    },
  },
});
