// Browser-safe helper: opens the OAuth popup and waits for the completion code.
export function waitForOAuthCompletion(popup: Window, connectorId: string) {
  return new Promise<string | null>((resolve, reject) => {
    const channel = new BroadcastChannel("mailcripty-app-user-oauth");
    let timeout: number | undefined;
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      channel.removeEventListener("message", onBroadcast);
      channel.close();
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
    const complete = (data: unknown) => {
      const payload = data as { type?: string; connectorId?: string; code?: unknown } | null;
      const type = payload?.type;
      if (
        payload?.connectorId !== connectorId ||
        (type !== "appUserConnectorOAuthComplete" && type !== "appUserConnectorOAuthFailed")
      ) {
        return;
      }
      cleanup();
      if (type === "appUserConnectorOAuthComplete") {
        const code = payload.code;
        resolve(typeof code === "string" ? code : null);
        return;
      }
      popup.close();
      reject(new Error("Collegamento non riuscito."));
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== popup) return;
      complete(event.data);
    };
    const onBroadcast = (event: MessageEvent) => complete(event.data);
    window.addEventListener("message", onMessage);
    channel.addEventListener("message", onBroadcast);

    // Google può isolare la finestra con COOP: in quel caso `popup.closed`
    // diventa inaffidabile anche se la finestra è ancora aperta. Attendiamo
    // quindi il callback esplicito invece di dichiararla chiusa in anticipo.
    timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Autorizzazione scaduta. Riprova a collegare Gmail."));
    }, 10 * 60 * 1000);
  });
}
