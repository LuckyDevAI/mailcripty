import { SeoFaq, CONTACT_FAQ } from "@/components/seo/SeoFaq";
import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Mail, Send, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteNav } from "@/components/layout/SiteNav";
import { Button } from "@/components/ui/button";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { resetTurnstile } from "@/lib/turnstile";
import { CONTACT_TOPICS, sendContactMessage, type ContactTopic } from "@/lib/contact.functions";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/contatti")({
  head: () => ({
    meta: [
      { title: "Contatti MailCripty — assistenza e piani" },
      {
        name: "description",
        content:
          "Scrivi al team MailCripty: piani, Enterprise, supporto tecnico e privacy. Modulo protetto, risposta da info@mailcripty.com.",
      },
      { property: "og:title", content: "Contatti MAILCRIPTY" },
      {
        property: "og:description",
        content:
          "Modulo contatti protetto di MAILCRIPTY: informazioni, piani, Enterprise, supporto tecnico e privacy.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://mailcripty.com/contatti" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://mailcripty.com/contatti" }],
  }),
  validateSearch: (search: Record<string, unknown>): { topic?: ContactTopic } => {
    const value = search["topic"];
    return CONTACT_TOPICS.includes(value as ContactTopic) ? { topic: value as ContactTopic } : {};
  },
  component: ContactPage,
});

const MIN_INTERVAL_MS = 30_000;

function ContactPage() {
  const { t, lang } = useI18n();
  const search = Route.useSearch();
  const send = useServerFn(sendContactMessage);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<(typeof CONTACT_TOPICS)[number]>(search.topic ?? "informazioni");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const widgetId = useRef<string | null>(null);
  const lastSent = useRef(0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Date.now() - lastSent.current < MIN_INTERVAL_MS) {
      toast.error(t("contact.rate"));
      return;
    }
    setBusy(true);
    try {
      const res = await send({
        data: {
          name,
          email,
          topic,
          message,
          lang,
          company_website: honeypot,
          turnstileToken: token,
        },
      });
      if (res.ok) {
        lastSent.current = Date.now();
        setDone(true);
        setMessage("");
        toast.success(t("contact.ok"));
      } else {
        toast.error(res.reason === "captcha" ? t("contact.captcha") : t("contact.error"));
      }
    } catch {
      toast.error(t("contact.error"));
    } finally {
      resetTurnstile(widgetId.current);
      setToken("");
      setBusy(false);
    }
  };

  const field =
    "h-10 w-full rounded-md border-2 border-ring bg-surface px-3 text-sm outline-none focus:border-ring";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to="/">
            <Logo size={36} withWordmark tagline />
          </Link>
          <div className="flex items-center gap-4">
            <SiteNav />
            <a
              href="mailto:info@mailcripty.com"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <Mail className="size-4" /> info@mailcripty.com
            </a>
          </div>
        </div>
      </header>

      <main className="grid-lines flex-1 py-12">
        <div className="mx-auto w-full max-w-2xl px-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            MAILCRIPTY
          </p>
          <h1 className="mt-2 font-mono text-3xl font-bold tracking-tight">
            {t("contact.title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {t("contact.subtitle")}
          </p>

          <form onSubmit={(e) => void submit(e)} className="panel mt-8 space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1.5 block text-muted-foreground">{t("contact.name")}</span>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={field}
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block text-muted-foreground">{t("contact.email")}</span>
                <input
                  required
                  type="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={field}
                  autoComplete="email"
                  placeholder="info@domain.com"
                />
              </label>
            </div>

            <label className="block text-sm">
              <span className="mb-1.5 block text-muted-foreground">{t("contact.topic")}</span>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as (typeof CONTACT_TOPICS)[number])}
                className={field}
              >
                {CONTACT_TOPICS.map((k) => (
                  <option key={k} value={k}>
                    {t(`contact.topic.${k}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block text-muted-foreground">{t("contact.message")}</span>
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={7}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-md border-2 border-ring bg-surface p-3 text-sm outline-none focus:border-ring"
              />
              <span className="mt-1 block text-right font-mono text-[10px] text-muted-foreground">
                {message.length}/2000
              </span>
            </label>

            <input
              name="company_website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              className="absolute left-[-9999px] size-0 opacity-0"
            />

            <TurnstileWidget onToken={setToken} onWidget={(id) => (widgetId.current = id)} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mr-1 inline size-3 text-primary" />
                {t("contact.privacy")}{" "}
                <Link to="/privacy" className="underline hover:text-foreground">
                  Privacy
                </Link>
                .
              </p>
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}{" "}
                {busy ? t("contact.sending") : t("contact.send")}
              </Button>
            </div>

            {done && (
              <p className="rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
                {t("contact.ok")}
              </p>
            )}
          </form>

          <p className="mt-6 text-xs text-muted-foreground">{t("contact.direct")}</p>
        </div>
        <SeoFaq items={CONTACT_FAQ} />
      </main>

      <SiteFooter />
    </div>
  );
}
