import { createFileRoute } from "@tanstack/react-router";

// Pagina di ritorno OAuth Gmail servita come HTML statico: non carica l'app
// React, quindi non può fallire durante il completamento del collegamento.
export const Route = createFileRoute("/api/public/oauth-gmail-return")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const success = url.searchParams.get("success") === "true";
        const code = url.searchParams.get("code");
        const offlineDisabled = url.searchParams.get("offline_access_allowed") === "false";
        const error = url.searchParams.get("error");

        const ok = success && (Boolean(code) || offlineDisabled);
        const payload = {
          type: ok ? "appUserConnectorOAuthComplete" : "appUserConnectorOAuthFailed",
          connectorId: "google_mail",
          code: ok && code ? code : null,
        };
        const message = ok
          ? "Collegamento completato. Puoi chiudere questa finestra."
          : error || "Collegamento non completato.";

        const html = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Collegamento Gmail</title>
<meta name="robots" content="noindex">
<style>body{margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0b1220;color:#cbd5e1;font-family:system-ui,sans-serif;font-size:14px;padding:24px;text-align:center}</style>
</head><body><p>${message.slice(0, 200).replace(/[<>&"']/g, "")}</p>
<script>
(function(){
  var payload = ${JSON.stringify(payload).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")};
  try { if (window.opener) window.opener.postMessage(payload, ${JSON.stringify(url.origin).replace(/</g, "\\u003c")}); } catch (e) {}
  try { var c = new BroadcastChannel("mailcripty-app-user-oauth"); c.postMessage(payload); c.close(); } catch (e) {}
  setTimeout(function(){ try { window.close(); } catch (e) {} }, 300);
})();
</script></body></html>`;

        return new Response(html, {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      },
    },
  },
});
