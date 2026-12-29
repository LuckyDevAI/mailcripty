import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireActiveAccount } from "@/lib/active-account-middleware";

const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
const CONNECTOR_ID = "google_mail";
const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
];

const requireGmailAccess = createMiddleware({ type: "function" })
  .middleware([requireActiveAccount])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase
      .from("gmail_access")
      .select("enabled")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error || !data?.enabled) {
      throw new Response("Gmail non disponibile per questo account", { status: 404 });
    }
    return next({ context });
  });

export const startGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireGmailAccess])
  .handler(async ({ context }) => {
    const clientKey = process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"];
    if (!clientKey) throw new Error("Gmail connector client is not configured");

    const request = getRequest();
    if (!request) throw new Error("OAuth must start from an app request.");
    const url = new URL(request.url);
    // Solo host noti: un header inoltrato non può scegliere la destinazione OAuth.
    const forwarded = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const sandboxHost =
      forwarded && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(lovable\.app|lovableproject\.com|lovable\.dev)$/i.test(forwarded)
        ? forwarded
        : null;
    const returnUrl = new URL(
      "/api/public/oauth-gmail-return",
      sandboxHost ? `https://${sandboxHost}` : url.origin,
    ).toString();

    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");
    const existing = await getConnectionKeyForUser(context.userId, CONNECTOR_ID);

    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: CONNECTOR_ID,
      appUserId: context.userId,
      clientAPIKey: clientKey,
      returnUrl,
      ...(existing ? { connectionAPIKey: existing } : {}),
      credentialsConfiguration: { scopes: GMAIL_SCOPES },
    });
    return { authorizationUrl };
  });

export const completeGmailConnection = createServerFn({ method: "POST" })
  .middleware([requireGmailAccess])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { saveConnectionKeyForUser } = await import("@/server/appUserConnections.server");
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(
      GATEWAY_BASE_URL,
      data.code,
    );
    if (connectorId !== CONNECTOR_ID) throw new Error("OAuth completion returned the wrong connector");
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true };
  });

async function gmailFetch(userId: string, path: string, init?: RequestInit) {
  const { callAsAppUser, appUserReconnectRequired } = await import(
    "@/integrations/lovable/appUserConnector"
  );
  const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");
  const connectionAPIKey = await getConnectionKeyForUser(userId, CONNECTOR_ID);
  if (!connectionAPIKey) return { state: "disconnected" as const };
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY_BASE_URL,
    connectionAPIKey,
    connectorId: CONNECTOR_ID,
    path,
    ...(init ? { init } : {}),
    requiredScopes: GMAIL_SCOPES,
  });
  if (await appUserReconnectRequired(res)) return { state: "reconnect" as const };
  if (!res.ok) {
    const body = await res.text();
    console.error(`Gmail request failed [${res.status}]: ${body}`);
    throw new Error(`Gmail request failed [${res.status}]: ${body}`);
  }
  return { state: "ok" as const, data: (await res.json()) as unknown };
}

export const getGmailStatus = createServerFn({ method: "GET" })
  .middleware([requireGmailAccess])
  .handler(async ({ context }) => {
    const result = await gmailFetch(context.userId, "/gmail/v1/users/me/profile");
    if (result.state !== "ok") {
      return { connected: false, reconnectRequired: result.state === "reconnect" };
    }
    const profile = result.data as { emailAddress?: string; messagesTotal?: number };
    return {
      connected: true,
      reconnectRequired: false,
      email: profile.emailAddress ?? null,
      messagesTotal: profile.messagesTotal ?? null,
    };
  });

export interface GmailListItem {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
  unread: boolean;
}

export const listGmailMessages = createServerFn({ method: "GET" })
  .middleware([requireGmailAccess])
  .handler(async ({ context }) => {
    const list = await gmailFetch(
      context.userId,
      "/gmail/v1/users/me/messages?maxResults=20&labelIds=INBOX",
    );
    if (list.state !== "ok") {
      return { connected: false, reconnectRequired: list.state === "reconnect", messages: [] as GmailListItem[] };
    }
    const ids = ((list.data as { messages?: { id: string }[] }).messages ?? []).map((m) => m.id);
    const messages: GmailListItem[] = [];
    for (const id of ids) {
      const detail = await gmailFetch(
        context.userId,
        `/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      );
      if (detail.state !== "ok") break;
      const msg = detail.data as {
        id: string;
        snippet?: string;
        labelIds?: string[];
        payload?: { headers?: { name: string; value: string }[] };
      };
      const header = (name: string) =>
        msg.payload?.headers?.find((h) => h.name.toLowerCase() === name)?.value ?? "";
      messages.push({
        id: msg.id,
        from: header("from"),
        subject: header("subject"),
        date: header("date"),
        snippet: msg.snippet ?? "",
        unread: (msg.labelIds ?? []).includes("UNREAD"),
      });
    }
    return { connected: true, reconnectRequired: false, messages };
  });

function base64Utf8(value: string): string {
  return btoa(Array.from(new TextEncoder().encode(value), (b) => String.fromCharCode(b)).join(""));
}

function encodeHeader(value: string): string {
  return /^[\x00-\x7F]*$/.test(value) ? value : `=?UTF-8?B?${base64Utf8(value)}?=`;
}

// Limite anti-abuso: massimo 30 invii Gmail ogni 10 minuti per utente.
const GMAIL_SEND_MAX = 30;
const GMAIL_SEND_WINDOW_MS = 10 * 60 * 1000;
const gmailSends = new Map<string, number[]>();
export function gmailSendLimited(userId: string, now = Date.now()): boolean {
  const recent = (gmailSends.get(userId) ?? []).filter((t) => now - t < GMAIL_SEND_WINDOW_MS);
  if (recent.length >= GMAIL_SEND_MAX) {
    gmailSends.set(userId, recent);
    return true;
  }
  recent.push(now);
  gmailSends.set(userId, recent);
  return false;
}

export const sendGmailMessage = createServerFn({ method: "POST" })
  .middleware([requireGmailAccess])
  .inputValidator((input: { to: string; subject: string; body: string }) => {
    const to = String(input?.to ?? "").trim();
    const subject = String(input?.subject ?? "").replace(/[\r\n]+/g, " ").trim();
    const body = String(input?.body ?? "");
    // Un solo destinatario valido, senza ritorni a capo (niente header aggiuntivi).
    if (to.length > 254 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z]{2,}$/.test(to)) {
      throw new Error("Destinatario non valido");
    }
    if (subject.length > 300) throw new Error("Oggetto troppo lungo");
    if (body.length > 50000) throw new Error("Messaggio troppo lungo");
    return { to, subject, body };
  })
  .handler(async ({ data, context }) => {
    if (gmailSendLimited(context.userId)) {
      throw new Error("Troppi invii: massimo 30 email ogni 10 minuti. Riprova tra poco.");
    }
    const raw = base64Utf8(
      [
        `To: ${data.to}`,
        `Subject: ${encodeHeader(data.subject)}`,
        "MIME-Version: 1.0",
        'Content-Type: text/plain; charset="UTF-8"',
        "",
        data.body,
      ].join("\r\n"),
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const result = await gmailFetch(context.userId, "/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    });
    if (result.state !== "ok") {
      return { sent: false, reconnectRequired: result.state === "reconnect" };
    }
    return { sent: true, reconnectRequired: false };
  });

export const disconnectGmail = createServerFn({ method: "POST" })
  .middleware([requireGmailAccess])
  .handler(async ({ context }) => {
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser, deleteConnectionKeyForUser } = await import(
      "@/server/appUserConnections.server"
    );
    const connectionAPIKey = await getConnectionKeyForUser(context.userId, CONNECTOR_ID);
    if (connectionAPIKey) {
      await disconnectAppUser({
        gatewayBaseUrl: GATEWAY_BASE_URL,
        connectionAPIKey,
        connectorId: CONNECTOR_ID,
      });
      await deleteConnectionKeyForUser(context.userId, CONNECTOR_ID);
    }
    return { ok: true };
  });
