import { createFileRoute } from "@tanstack/react-router";
import { CANARY_PUBLIC_KEY, canaryOverdue, romeToday } from "@/lib/warrant-canary";

export const Route = createFileRoute("/canary.json")({
  server: {
    handlers: {
      GET: async () => {
        const { readCanary } = await import("@/lib/warrant-canary.server");
        const canary = await readCanary().catch(() => null);
        if (!canary) return Response.json({ error: "unavailable" }, { status: 503 });
        return Response.json(
          {
            ...canary,
            algorithm: "Ed25519",
            publicKey: CANARY_PUBLIC_KEY,
            publicKeyUrl: "https://mailcripty.com/canary.pub",
            overdue: canaryOverdue(canary.expiresOn, romeToday()),
          },
          { headers: { "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } },
        );
      },
    },
  },
});
