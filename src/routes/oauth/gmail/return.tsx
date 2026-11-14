import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/oauth/gmail/return")({
  component: OAuthReturn,
  head: () => ({
    meta: [
      { title: "Collegamento Gmail | MailCripty" },
      { name: "description", content: "Completamento sicuro del collegamento Gmail al tuo account MailCripty." },
      { property: "og:title", content: "Collegamento Gmail | MailCripty" },
      { property: "og:description", content: "Conferma del collegamento Gmail a MailCripty." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function OAuthReturn() {
  const [message, setMessage] = useState("Completamento del collegamento…");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const notify = (
      type: "appUserConnectorOAuthComplete" | "appUserConnectorOAuthFailed",
      code?: string,
    ) => {
      const payload = { type, connectorId: "google_mail", code: code ?? null };
      window.opener?.postMessage(payload, window.location.origin);
      const channel = new BroadcastChannel("mailcripty-app-user-oauth");
      channel.postMessage(payload);
      channel.close();
      window.close();
    };

    if (params.get("success") !== "true") {
      setMessage(params.get("error") ?? "Collegamento non completato.");
      notify("appUserConnectorOAuthFailed");
      return;
    }
    const code = params.get("code");
    if (!code) {
      if (params.get("offline_access_allowed") === "false") {
        notify("appUserConnectorOAuthComplete");
        return;
      }
      setMessage("Collegamento senza codice di scambio.");
      notify("appUserConnectorOAuthFailed");
      return;
    }
    notify("appUserConnectorOAuthComplete", code);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-8 text-sm text-muted-foreground">
      <p>{message}</p>
    </main>
  );
}
