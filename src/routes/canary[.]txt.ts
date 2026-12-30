import { createFileRoute } from "@tanstack/react-router";

/** Il testo firmato, byte per byte. */
export const Route = createFileRoute("/canary.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { readCanary } = await import("@/lib/warrant-canary.server");
        const canary = await readCanary().catch(() => null);
        if (!canary) return new Response("unavailable\n", { status: 503 });
        return new Response(canary.payload, {
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" },
        });
      },
    },
  },
});
