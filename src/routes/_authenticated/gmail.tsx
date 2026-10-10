import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { waitForOAuthCompletion } from "@/lib/appUserConnectorClient";
import {
  completeGmailConnection,
  disconnectGmail,
  getGmailStatus,
  listGmailMessages,
  sendGmailMessage,
} from "@/lib/gmail.functions";
import { Inbox, Loader2, LogOut, Mail, RefreshCw, Send } from "lucide-react";

export const Route = createFileRoute("/_authenticated/gmail")({
  head: () => ({
    meta: [
      { title: "Gmail collegata — MAILCRIPTY" },
      {
        name: "description",
        content:
          "Collega la tua casella Gmail a MailCripty per leggere e inviare messaggi senza uscire dall'app.",
      },
      { property: "og:title", content: "Gmail collegata — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Leggi e invia la posta Gmail direttamente da MailCripty.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GmailPage,
});

function GmailPage() {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ["gmail", "status"], queryFn: () => getGmailStatus() });
  const messages = useQuery({
    queryKey: ["gmail", "messages"],
    queryFn: () => listGmailMessages(),
    enabled: status.data?.connected === true,
  });

  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [authUrl, setAuthUrl] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () => sendGmailMessage({ data: { to, subject, body } }),
    onSuccess: (res) => {
      if (res.sent) {
        toast.success("Email inviata da Gmail");
        setTo("");
        setSubject("");
        setBody("");
      } else {
        toast.error("Il collegamento Gmail va rinnovato");
        void queryClient.invalidateQueries({ queryKey: ["gmail"] });
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const disconnect = useMutation({
    mutationFn: () => disconnectGmail(),
    onSuccess: () => {
      toast.success("Gmail scollegata");
      void queryClient.invalidateQueries({ queryKey: ["gmail"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function connect() {
    setConnecting(true);
    setAuthUrl(null);
    const popup = window.open("about:blank", "mailcripty-gmail", "width=620,height=760");
    if (!popup) {
      toast.error("Finestra bloccata. Consenti i popup e riprova.");
      setConnecting(false);
      return;
    }

    popup.document.title = "Collegamento Gmail";
    popup.document.body.textContent = "Apertura di Google in corso…";
    popup.document.body.style.cssText =
      "margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1220;color:#cbd5e1;font:14px system-ui,sans-serif";

    try {
      const { startGmailConnect } = await import("@/lib/gmail.functions");
      const { authorizationUrl } = await startGmailConnect();
      setAuthUrl(authorizationUrl);
      const completion = waitForOAuthCompletion(popup, "google_mail");
      popup.location.replace(authorizationUrl);
      popup.focus();
      const code = await completion;
      if (code) await completeGmailConnection({ data: { code } });
      toast.success("Gmail collegata");
      await queryClient.invalidateQueries({ queryKey: ["gmail"] });
    } catch (error) {
      popup?.close();
      toast.error(error instanceof Error ? error.message : "Collegamento non riuscito");
    } finally {
      setConnecting(false);
    }
  }

  const connected = status.data?.connected === true;
  const needsReconnect = status.data?.reconnectRequired === true;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Logo size={32} withWordmark />
          <Link to="/mailcripty" className="text-sm text-muted-foreground hover:text-foreground">
            <Inbox className="mr-1 inline size-4" /> Torna alla posta
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
        <section className="rounded-xl border border-border bg-surface p-6">
          <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <Mail className="size-5 text-primary" /> Casella Gmail
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Collega il tuo account Gmail per leggere e inviare messaggi senza uscire da MailCripty.
            I messaggi Gmail non sono cifrati end-to-end: restano sui server di Google.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {status.isLoading ? (
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            ) : connected ? (
              <>
                <span className="rounded-full border border-border bg-surface-raised px-3 py-1 text-xs text-muted-foreground">
                  {status.data?.email ?? "Account collegato"}
                </span>
                <Button variant="outline" size="sm" onClick={() => void messages.refetch()}>
                  <RefreshCw className="mr-1 size-4" /> Aggiorna
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => disconnect.mutate()}
                  disabled={disconnect.isPending}
                >
                  <LogOut className="mr-1 size-4" /> Scollega
                </Button>
              </>
            ) : (
              <Button onClick={() => void connect()} disabled={connecting}>
                {connecting ? <Loader2 className="mr-1 size-4 animate-spin" /> : null}
                {needsReconnect ? "Ricollega Gmail" : "Collega Gmail"}
              </Button>
            )}
          </div>

          {authUrl ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Se la finestra non si apre,{" "}
              <a
                href={authUrl}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline underline-offset-4"
              >
                apri qui l'autorizzazione Google
              </a>
              .
            </p>
          ) : null}
        </section>


        {connected ? (
          <>
            <section className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Posta in arrivo Gmail
              </h2>
              {messages.isLoading ? (
                <p className="mt-4 text-sm text-muted-foreground">Caricamento…</p>
              ) : (messages.data?.messages.length ?? 0) === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Nessun messaggio.</p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {messages.data?.messages.map((m) => (
                    <li key={m.id} className="py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p
                          className={`text-sm ${m.unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                        >
                          {m.from}
                        </p>
                        <p className="text-xs text-muted-foreground">{m.date}</p>
                      </div>
                      <p className="text-sm text-foreground">{m.subject || "(senza oggetto)"}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.snippet}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Invia da Gmail
              </h2>
              <div className="mt-4 grid gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="gmail-to">Destinatario</Label>
                  <Input
                    id="gmail-to"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="info@domain.com"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Label htmlFor="gmail-subject" className="w-20 shrink-0">Oggetto</Label>
                  <Input
                    id="gmail-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="flex-1"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="gmail-body">Messaggio</Label>
                  <Textarea
                    id="gmail-body"
                    rows={6}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </div>
                <div>
                  <Button
                    onClick={() => send.mutate()}
                    disabled={send.isPending || !to || !body}
                  >
                    {send.isPending ? (
                      <Loader2 className="mr-1 size-4 animate-spin" />
                    ) : (
                      <Send className="mr-1 size-4" />
                    )}
                    Invia
                  </Button>
                </div>
              </div>
            </section>
          </>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
