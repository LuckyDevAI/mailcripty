import { createFileRoute } from "@tanstack/react-router";
import { asMailDomain, WKD_HEADERS } from "@/lib/mail-interoperability";

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const directPolicy = url.pathname === "/.well-known/openpgpkey/policy" && (asMailDomain(url.hostname) || url.hostname === "localhost");
  const advancedDomain = url.pathname.match(/^\/\.well-known\/openpgpkey\/(mailcripty\.(?:com|eu))\/policy$/)?.[1];
  const advancedPolicy = advancedDomain && (url.hostname === `openpgpkey.${advancedDomain}` || url.hostname === "localhost");
  if (directPolicy || advancedPolicy) {
    return new Response(null, { status: request.method === "OPTIONS" ? 204 : 200, headers: { ...WKD_HEADERS, "content-type": "text/plain; charset=utf-8" } });
  }
  const { serveWkdKey } = await import("@/lib/wkd.server");
  return serveWkdKey(request);
}

export const Route = createFileRoute("/.well-known/openpgpkey/$")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
      HEAD: ({ request }) => handle(request),
      OPTIONS: ({ request }) => handle(request),
    },
  },
});