import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Ogni giorno: avvisa gli amministratori prima della scadenza. Non rinnova mai la dichiarazione.
export const Route = createFileRoute("/api/public/canary-reminder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const failure = await authenticateCronRequest(request);
        if (failure) return failure;
        const { remindCanary } = await import("@/lib/warrant-canary.server");
        try {
          return Response.json(await remindCanary());
        } catch (error) {
          console.error("canary reminder failed", error);
          return Response.json({ ok: false }, { status: 503 });
        }
      },
    },
  },
});
