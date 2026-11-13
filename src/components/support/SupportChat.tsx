import { useEffect, useRef, useState } from "react";
import { LifeBuoy, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { TURNSTILE_ENABLED } from "@/lib/turnstile";
import { supabase } from "@/integrations/supabase/client";

export const SUPPORT_CHAT_EVENT = "mailcripty:open-support";

type Msg = { role: "user" | "assistant"; content: string; sig?: string };

const FAQ_KEYS = ["support.faq1", "support.faq2", "support.faq3", "support.faq4"];

export function SupportChat() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [token, setTokenState] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const tokenRef = useRef("");
  const sessionRef = useRef("");
  const setToken = (v: string) => {
    tokenRef.current = v;
    setTokenState(v);
    if (v) setNeedsVerify(false);
  };
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener(SUPPORT_CHAT_EVENT, handler);
    return () => window.removeEventListener(SUPPORT_CHAT_EVENT, handler);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || loading) return;
    const next = [...messages, { role: "user" as const, content: question }];
    setMessages(next);
    setInput("");
    setLoading(true);
    // Attende che la verifica anti-robot sia pronta prima della prima domanda.
    if (TURNSTILE_ENABLED && messages.length === 0) {
      for (let i = 0; i < 60 && !tokenRef.current; i++) await new Promise((r) => setTimeout(r, 250));
    }
    try {
      const { data: sess } = await supabase.auth.getSession();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (sess.session?.access_token) headers['Authorization'] = `Bearer ${sess.session.access_token}`;
      let res = await fetch("/api/support-chat", {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: next, token: tokenRef.current || token, session: sessionRef.current, lang }),
      });
      // Sessione anti-robot scaduta (30 min): ripropone il controllo e riprova una volta.
      if (res.status === 403 && TURNSTILE_ENABLED) {
        sessionRef.current = "";
        setToken("");
        setNeedsVerify(true);
        for (let i = 0; i < 240 && !tokenRef.current; i++) await new Promise((r) => setTimeout(r, 250));
        if (tokenRef.current) {
          res = await fetch("/api/support-chat", {
            method: "POST",
            headers,
            body: JSON.stringify({ messages: next, token: tokenRef.current, session: "", lang }),
          });
        }
      }
      const data = (await res.json()) as { reply?: string; error?: string; sig?: string; session?: string };
      if (data.session) sessionRef.current = data.session;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ??
            data.error ??
            t("support.error"),
          ...(data.reply && data.sig ? { sig: data.sig } : {}),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: t("support.error") },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex h-[520px] w-[min(380px,calc(100vw-2rem))] flex-col rounded-xl border border-border bg-surface-raised shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-foreground">
          <LifeBuoy className="size-4 text-primary" /> {t("support.title")}
        </span>
        <button
          type="button"
          aria-label={t("support.close")}
          onClick={() => setOpen(false)}
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
        <div className="max-w-[95%] whitespace-pre-wrap text-foreground">{t("support.welcome")}</div>
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === "user"
                ? "ml-auto max-w-[85%] rounded-lg bg-primary px-3 py-2 text-primary-foreground"
                : "max-w-[95%] whitespace-pre-wrap text-foreground"
            }
          >
            {m.content}
          </div>
        ))}
        {loading && <p className="text-xs text-muted-foreground">{t("support.writing")}</p>}
        {TURNSTILE_ENABLED && (messages.length <= 1 || needsVerify) && (
          <div className="pt-2">
            {/* key: forza un nuovo controllo quando la sessione anti-robot scade */}
            <TurnstileWidget key={needsVerify ? "reverify" : "initial"} onToken={setToken} />
          </div>
        )}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {FAQ_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => void send(t(key))}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {t(key)}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("support.placeholder")}
          className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()}>
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
