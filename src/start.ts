import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { applySecurityHeaders } from "./lib/security-headers";
import { canonicalRedirectTarget } from "./lib/site-edition-redirect";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const securityHeadersMiddleware = createMiddleware().server(async ({ next, request }) => {
  const response = await next();
  if (new URL(request.url).pathname.startsWith("/lovable/")) return response;
  const context = {
    isDev: process.env["NODE_ENV"] !== "production",
    host: request.headers.get("x-forwarded-host") ?? new URL(request.url).host,
  };
  const res = response as unknown as { response?: Response };
  if (res.response instanceof Response) applySecurityHeaders(res.response, context);
  else if (response instanceof Response) applySecurityHeaders(response, context);
  return response;
});


/** One public site: the european host and the www variants answer with a permanent redirect. */
const canonicalHostMiddleware = createMiddleware().server(async ({ next, request }) => {
  const target = canonicalRedirectTarget(new URL(request.url), request.headers.get("x-forwarded-host"));
  if (target) {
    return new Response(null, {
      status: 301,
      headers: { location: target, "cache-control": "public, max-age=0, must-revalidate" },
    });
  }
  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  if (new URL(request.url).pathname.startsWith("/lovable/")) {
    return next();
  }
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [securityHeadersMiddleware, canonicalHostMiddleware, errorMiddleware, csrfMiddleware],
}));

