import { createFileRoute } from "@tanstack/react-router";
import { asMailDomain, mtaStsPolicy } from "@/lib/mail-interoperability";

function handle(request: Request): Response {
  const hostname = new URL(request.url).hostname;
  const domain = asMailDomain(hostname.replace(/^mta-sts\./, "")) ?? (hostname === "localhost" ? "mailcripty.com" : null);
  if (!domain) return new Response(null, { status: 404 });
  return new Response(request.method === "HEAD" ? null : mtaStsPolicy(domain), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}

export const Route = createFileRoute("/.well-known/mta-sts.txt")({
  server: { handlers: { GET: ({ request }) => handle(request), HEAD: ({ request }) => handle(request) } },
});