import { createFileRoute } from "@tanstack/react-router";
import { CSP_REPORT_MAX_BYTES, parseCspReports } from "@/lib/csp-report";

/** Riceve dal browser le violazioni CSP: nessuna lettura, nessun salvataggio di dati personali. */
export const Route = createFileRoute("/api/public/csp-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const type = request.headers.get("content-type") ?? "";
        if (!/^application\/(csp-report|reports\+json)\b/.test(type)) return new Response(null, { status: 415 });
        if (Number(request.headers.get("content-length") ?? 0) > CSP_REPORT_MAX_BYTES) return new Response(null, { status: 413 });
        const raw = await request.text();
        if (raw.length > CSP_REPORT_MAX_BYTES) return new Response(null, { status: 413 });
        try {
          for (const violation of parseCspReports(JSON.parse(raw))) console.warn("csp violation", JSON.stringify(violation));
        } catch {
          return new Response(null, { status: 400 });
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
