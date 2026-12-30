import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { ArrowLeft, Copy, Inbox, Loader2, Lock, MessageSquarePlus, Send, Timer, Trash2 } from "lucide-react";
import { unlockVaultKey } from "@/lib/vault-unlock";
import { proveVaultUnlock } from "@/lib/vault-proof";
import { readVaultSession, saveVaultSession } from "@/lib/vaultSession";
import { CHAT_TIMERS, decryptChat, encryptChat, isChatId } from "@/lib/chat-crypto";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Chat cifrata — MAILCRIPTY" },
      { name: "description", content: "Chat end-to-end cifrata tramite email MailCripty o Chat ID anonimo." },
      { property: "og:title", content: "Chat cifrata — MAILCRIPTY" },
      { property: "og:description", content: "Messaggi istantanei cifrati, anche anonimi, con autodistruzione." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

type Conv = { id: string; user_a: string; user_b: string; label_for_a: string; label_for_b: string; last_message_at: string };
type Msg = {
  id: string; sender_id: string; recipient_id: string; iv: string; ciphertext: string;
  key_for_recipient: string; key_for_sender: string; expires_at: string | null; read_at: string | null; created_at: string;
};

const short = (s: string) => (isChatId(s) ? `${s.slice(0, 8)}…${s.slice(-6)}` : s);

function ChatPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ public_key_jwk: string | null; encrypted_private_key: unknown } | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [master, setMaster] = useState("");
  const [identity, setIdentity] = useState<{ chat_id: string; discoverable_by_email: boolean } | null>(null);
  const [convs, setConvs] = useState<Conv[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [plain, setPlain] = useState<Record<string, string>>({});
  const [peerKey, setPeerKey] = useState<{ id: string; jwk: string } | null>(null);
  const [newPeer, setNewPeer] = useState("");
  const [text, setText] = useState("");
  const [timer, setTimer] = useState(0);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;
      const { data: p } = await supabase.from("profiles").select("public_key_jwk, encrypted_private_key").eq("id", uid).maybeSingle();
      setProfile(p);
      const saved = readVaultSession(uid);
      if (saved && p?.encrypted_private_key) {
        try {
          keyRef.current = await unlockVaultKey(uid, p.encrypted_private_key as never, saved.secret);
          setUnlocked(true);
        } catch { /* richiede Master Password */ }
      }
    })();
  }, []);

  const unlock = async () => {
    if (!userId || !profile?.encrypted_private_key) return;
    setBusy(true);
    try {
      keyRef.current = await unlockVaultKey(userId, profile.encrypted_private_key as never, master);
      saveVaultSession(userId, master);
      setMaster("");
      setUnlocked(true);
    } catch {
      toast.error("Master Password errata");
    } finally { setBusy(false); }
  };

  const loadConvs = useCallback(async () => {
    const { data } = await supabase.from("chat_conversations").select("*").order("last_message_at", { ascending: false });
    setConvs((data ?? []) as Conv[]);
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    void supabase.rpc("my_chat_identity").then(({ data }) => setIdentity(data?.[0] ?? null));
    void loadConvs();
  }, [unlocked, loadConvs]);

  const loadMsgs = useCallback(async (conv: string) => {
    const { data } = await supabase.from("chat_messages").select("*").eq("conversation_id", conv).order("created_at");
    const rows = (data ?? []) as Msg[];
    setMsgs(rows);
    if (userId) {
      const unread = rows.filter((m) => m.recipient_id === userId && !m.read_at).map((m) => m.id);
      if (unread.length) await supabase.from("chat_messages").update({ read_at: new Date().toISOString() }).in("id", unread);
    }
  }, [userId]);

  useEffect(() => {
    if (!active) return;
    setPeerKey(null);
    void loadMsgs(active);
    void supabase.rpc("chat_peer_key", { _conversation: active }).then(({ data }) => {
      const r = data?.[0];
      if (r?.public_key_jwk) setPeerKey({ id: r.peer_id, jwk: r.public_key_jwk });
    });
  }, [active, loadMsgs]);

  // Decifra localmente
  useEffect(() => {
    const key = keyRef.current;
    if (!key || !userId) return;
    const todo = msgs.filter((m) => plain[m.id] === undefined);
    if (!todo.length) return;
    void Promise.all(todo.map(async (m) => {
      try {
        return [m.id, await decryptChat(m.iv, m.ciphertext, m.sender_id === userId ? m.key_for_sender : m.key_for_recipient, key)] as const;
      } catch { return [m.id, "⚠ Messaggio non decifrabile"] as const; }
    })).then((pairs) => setPlain((prev) => ({ ...prev, ...Object.fromEntries(pairs) })));
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, userId, plain]);

  // Arrivo istantaneo dei messaggi
  useEffect(() => {
    if (!unlocked || !userId) return;
    const ch = supabase
      .channel(`chat-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `recipient_id=eq.${userId}` }, (payload) => {
        const m = payload.new as Msg & { conversation_id: string };
        if (m.conversation_id === active) void loadMsgs(m.conversation_id);
        void loadConvs();
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [unlocked, userId, active, loadMsgs, loadConvs]);

  const startChat = async () => {
    const q = newPeer.trim();
    if (!q) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("start_chat", { _query: q });
    setBusy(false);
    if (error || !data) { toast.error("Utente non trovato o non raggiungibile"); return; }
    setNewPeer("");
    await loadConvs();
    setActive(data);
  };

  const send = async () => {
    const body = text.trim();
    if (!body || !active || !peerKey || !profile?.public_key_jwk || !userId) return;
    if (body.length > 10000) { toast.error("Messaggio troppo lungo"); return; }
    setBusy(true);
    try {
      const c = await encryptChat(body, peerKey.jwk, profile.public_key_jwk);
      const insert = () => supabase.from("chat_messages").insert({
        conversation_id: active, sender_id: userId, recipient_id: peerKey.id, ...c,
        expires_at: timer ? new Date(Date.now() + timer).toISOString() : null,
      });
      let { error } = await insert();
      // Lo sblocco sul server può essere scaduto mentre la chat è rimasta aperta.
      if (error?.code === "42501" && keyRef.current && await proveVaultUnlock(keyRef.current)) ({ error } = await insert());
      if (error) throw error;
      setText("");
      await loadMsgs(active);
      void loadConvs();
    } catch { toast.error("Invio non riuscito"); } finally { setBusy(false); }
  };

  const del = async (id: string) => {
    await supabase.from("chat_messages").delete().eq("id", id);
    setMsgs((p) => p.filter((m) => m.id !== id));
  };

  const toggleDiscover = async (v: boolean) => {
    if (!userId) return;
    const { error } = await supabase.from("chat_identities").update({ discoverable_by_email: v }).eq("user_id", userId);
    if (error) toast.error("Impostazione non salvata");
    else setIdentity((i) => (i ? { ...i, discoverable_by_email: v } : i));
  };

  const copy = (s: string) => void navigator.clipboard.writeText(s).then(() => toast.success("Copiato"));
  const label = (c: Conv) => (c.user_a === userId ? c.label_for_a : c.label_for_b);
  const activeConv = useMemo(() => convs.find((c) => c.id === active), [convs, active]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <Link to="/"><Logo /></Link>
        <div className="ml-auto flex gap-2">
          <Button asChild variant="secondary" size="sm"><Link to="/mailcripty"><Inbox className="size-4" /> Posta</Link></Button>
        </div>
      </header>

      {!unlocked ? (
        <div className="mx-auto mt-16 w-full max-w-sm space-y-3 px-4">
          <h1 className="flex items-center gap-2 text-xl font-semibold"><Lock className="size-5" /> Sblocca la chat</h1>
          <p className="text-sm text-muted-foreground">Inserisci la Master Password: i messaggi si decifrano solo su questo dispositivo.</p>
          {profile && !profile.encrypted_private_key ? (
            <p className="text-sm">Configura prima la tua cassetta in <Link to="/mailcripty" className="underline">Posta</Link>.</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); void unlock(); }} className="space-y-2">
              <Input type="password" value={master} onChange={(e) => setMaster(e.target.value)} placeholder="Master Password" autoFocus />
              <Button type="submit" disabled={busy || !master} className="w-full">{busy ? <Loader2 className="size-4 animate-spin" /> : "Sblocca"}</Button>
            </form>
          )}
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 md:grid-cols-[320px_1fr]">
          <aside className={`space-y-3 border-border p-3 md:border-r ${active ? "hidden md:block" : ""}`}>
            {identity && (
              <div className="space-y-2 rounded-lg border border-border bg-surface p-3 text-sm">
                <div className="font-medium">Il mio Chat ID</div>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate text-xs">{identity.chat_id}</code>
                  <Button size="sm" variant="ghost" onClick={() => copy(identity.chat_id)} aria-label="Copia Chat ID"><Copy className="size-4" /></Button>
                </div>
                <label className="flex items-center justify-between gap-2 text-xs">
                  <span>Trovabile tramite la mia email</span>
                  <Switch checked={identity.discoverable_by_email} onCheckedChange={(v) => void toggleDiscover(v)} />
                </label>
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); void startChat(); }} className="flex gap-2">
              <Input value={newPeer} onChange={(e) => setNewPeer(e.target.value)} placeholder="Email MailCripty o Chat ID" />
              <Button type="submit" size="icon" disabled={busy} aria-label="Nuova conversazione"><MessageSquarePlus className="size-4" /></Button>
            </form>
            <ul className="space-y-1">
              {convs.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setActive(c.id)} className={`w-full truncate rounded-md px-3 py-2 text-left text-sm ${c.id === active ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}>
                    {short(label(c))}
                  </button>
                </li>
              ))}
              {!convs.length && <li className="text-xs text-muted-foreground">Nessuna conversazione.</li>}
            </ul>
          </aside>

          <section className={`flex min-h-[70vh] flex-col ${active ? "" : "hidden md:flex"}`}>
            {!activeConv ? (
              <div className="m-auto text-sm text-muted-foreground">Seleziona o avvia una conversazione cifrata.</div>
            ) : (
              <>
                <div className="flex items-center gap-2 border-b border-border p-3">
                  <Button size="icon" variant="ghost" className="md:hidden" onClick={() => setActive(null)} aria-label="Indietro"><ArrowLeft className="size-4" /></Button>
                  <Lock className="size-4 text-primary" />
                  <span className="min-w-0 truncate text-sm font-medium">{short(label(activeConv))}</span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {msgs.map((m) => {
                    const mine = m.sender_id === userId;
                    return (
                      <div key={m.id} className={`group flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] break-words rounded-2xl px-3 py-2 text-sm ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                          <div className="whitespace-pre-wrap">{plain[m.id] ?? "…"}</div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] opacity-70">
                            {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            {m.expires_at && <Timer className="size-3" />}
                            {mine && (m.read_at ? "Letto" : "Inviato")}
                            <button onClick={() => void del(m.id)} aria-label="Elimina messaggio" className="opacity-0 group-hover:opacity-100"><Trash2 className="size-3" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>
                <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-center gap-2 border-t border-border p-3">
                  <select value={timer} onChange={(e) => setTimer(Number(e.target.value))} aria-label="Autodistruzione" className="h-9 rounded-md border border-input bg-background px-2 text-xs">
                    {CHAT_TIMERS.map((t) => <option key={t.ms} value={t.ms}>{t.ms ? `⏱ ${t.label}` : "Nessun timer"}</option>)}
                  </select>
                  <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Messaggio cifrato…" className="flex-1" />
                  <Button type="submit" size="icon" disabled={busy || !text.trim() || !peerKey} aria-label="Invia"><Send className="size-4" /></Button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
