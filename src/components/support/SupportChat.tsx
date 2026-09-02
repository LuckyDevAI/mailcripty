import { useEffect, useRef, useState } from "react";
import { LifeBuoy, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const SUPPORT_CHAT_EVENT = "mailcripty:open-support";

type Msg = { role: "user" | "assistant"; content: string };

const FAQ = [
  "Cos'è la Master Password?",
  "Quali piani sono disponibili?",
  "Come creo un alias?",
  "Posso scrivere a email non cifrate?",
];

const WELCOME: Msg = {
  role: "assistant",
  content:
    "Ciao! Sono l'assistente MailCripty. Chiedimi di crittografia, piani, alias, app desktop o account.",
};

export function SupportChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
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
    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => m !== WELCOME) }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ??
            data.error ??
            "Errore temporaneo. Riprova o scrivi a info@mailcripty.com.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connessione non riuscita. Riprova tra poco." },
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
          <LifeBuoy className="size-4 text-primary" /> Support
        </span>
        <button
          type="button"
          aria-label="Chiudi supporto"
          onClick={() => setOpen(false)}
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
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
        {loading && <p className="text-xs text-muted-foreground">Sto scrivendo…</p>}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {FAQ.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void send(q)}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {q}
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
          placeholder="Scrivi la tua domanda…"
          className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()}>
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
