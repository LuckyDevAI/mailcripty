import { SIGNUP_MAIL_DOMAIN } from "@/lib/site-edition";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Lock, ShieldCheck, Send, KeyRound, Download, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MailBodyText } from "@/components/mail/MailBodyText";
import { HandleField, type HandleStatus } from "@/components/auth/HandleField";
import { useSiteEdition } from "@/lib/site-edition-context";
import { PasswordField } from "@/components/auth/PasswordField";
import { TurnstileWidget } from "@/components/contact/TurnstileWidget";
import { verifySignupChallenge } from "@/lib/signup-guard.functions";
import { TURNSTILE_ENABLED, resetTurnstile } from "@/lib/turnstile";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import {
  decryptWithOtp,
  encryptWithOtp,
  normalizeOtp,
  otpFingerprint,
  tokenFingerprint,
} from "@/lib/secureShare";
import { createVault, encryptMessage } from "@/lib/crypto";
import { deriveSecureAttachmentKey } from "@/lib/secureShare";
import { decryptSecureAttachmentMetadata, downloadSecureAttachment, formatBytes, type SecureAttachmentRow } from "@/lib/attachments";
import { hybridKeysEnabled } from "@/lib/hybrid-rollout";
import {
  getSecureThreadMeta,
  getSecureThreadSenderKey,
  importSecureThreadToInbox,
  openSecureThread,
  replySecureThread,
} from "@/lib/secure-share.functions";

export const Route = createFileRoute("/sicuro/$token")({
  head: () => ({
    meta: [
      { title: "Cassetta sicura — MailCripty" },
      {
        name: "description",
        content:
          "Apri il messaggio protetto che hai ricevuto: il contenuto resta cifrato e si sblocca solo con il codice di accesso.",
      },
      { property: "og:title", content: "Cassetta sicura — MailCripty" },
      {
        property: "og:description",
        content: "Messaggio cifrato end-to-end, leggibile solo con il tuo codice di accesso.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SecureMailbox,
});

type PlainMessage = {
  id: string;
  direction: string;
  subject: string;
  body: string;
  createdAt: string;
};

function SecureMailbox() {
  const { mailDomain } = useSiteEdition();
  const { token } = Route.useParams();
  const { t } = useI18n();
  const navigate = useNavigate();

  const metaFn = useServerFn(getSecureThreadMeta);
  const openFn = useServerFn(openSecureThread);
  const senderKeyFn = useServerFn(getSecureThreadSenderKey);
  const replyFn = useServerFn(replySecureThread);
  const importFn = useServerFn(importSecureThreadToInbox);

  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<{
    senderAddress: string;
    recipientEmail: string;
    salt: string;
    expiresAt: string;
  } | null>(null);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<PlainMessage[] | null>(null);
  const [attachments, setAttachments] = useState<SecureAttachmentRow[]>([]);
  const secureKeyRef = useRef<CryptoKey | null>(null);
  const [reply, setReply] = useState("");
  const hashesRef = useRef<{ tokenHash: string; otpHash: string } | null>(null);

  // Attivazione dashboard ospite
  const [showActivate, setShowActivate] = useState(false);
  const [handle, setHandle] = useState("");
  const [humanToken, setHumanToken] = useState("");
  const humanWidget = useRef<string | null>(null);
  const [handleStatus, setHandleStatus] = useState<HandleStatus>("idle");
  const [password, setPassword] = useState("");
  const [master, setMaster] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const tokenHash = await tokenFingerprint(token);
        const res = await metaFn({ data: { tokenHash } });
        if (cancelled) return;
        if (res.found) {
          setMeta({
            senderAddress: res.senderAddress,
            recipientEmail: res.recipientEmail,
            salt: res.salt,
            expiresAt: res.expiresAt,
          });
        }
      } catch {
        /* link non valido */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, metaFn]);

  const decryptAll = async (
    rows: Array<{
      id: string;
      direction: string;
      iv: string;
      ciphertext: string;
      subject_ciphertext: string | null;
      created_at: string;
    }>,
    code: string,
    salt: string,
  ): Promise<PlainMessage[]> => {
    const out: PlainMessage[] = [];
    for (const row of rows) {
      const body = await decryptWithOtp({ iv: row.iv, ciphertext: row.ciphertext }, code, salt);
      let subject = "";
      if (row.subject_ciphertext) {
        const [iv, ciphertext] = row.subject_ciphertext.split(".");
        if (iv && ciphertext) {
          subject = await decryptWithOtp({ iv, ciphertext }, code, salt);
        }
      }
      out.push({
        id: row.id,
        direction: row.direction,
        subject,
        body,
        createdAt: row.created_at,
      });
    }
    return out;
  };

  const handleOpen = async () => {
    if (!meta || !otp.trim()) return;
    setBusy(true);
    try {
      const code = normalizeOtp(otp);
      const tokenHash = await tokenFingerprint(token);
      const otpHash = await otpFingerprint(code, meta.salt);
      const res = await openFn({ data: { tokenHash, otpHash } });
      if (!res.ok) {
        toast.error(
          res.reason === "rate_limited" ? t("secure.tooMany") : t("secure.badCode"),
        );
        return;
      }
      hashesRef.current = { tokenHash, otpHash };
      const key = await deriveSecureAttachmentKey(code, meta.salt);
      secureKeyRef.current = key;
      setMessages(await decryptAll(res.messages, code, meta.salt));
      const decryptedAttachments = await Promise.all((res.attachments ?? []).map(async (row) => {
        const metadata = await decryptSecureAttachmentMetadata(row, key);
        return { ...row, filename: metadata.name, mime_type: metadata.mime, plain_size_bytes: metadata.size };
      }));
      setAttachments(decryptedAttachments);
    } catch {
      toast.error(t("secure.badCode"));
    } finally {
      setBusy(false);
    }
  };

  const handleAttachmentDownload = async (row: SecureAttachmentRow) => {
    if (!hashesRef.current || !secureKeyRef.current) return;
    try {
      await downloadSecureAttachment(row, hashesRef.current.tokenHash, hashesRef.current.otpHash, secureKeyRef.current);
    } catch {
      toast.error("Allegato non scaricato", { description: "Riprova tra poco." });
    }
  };

  const handleReply = async () => {
    if (!meta || !reply.trim() || !hashesRef.current) return;
    setBusy(true);
    try {
      const code = normalizeOtp(otp);
      const keyRes = await senderKeyFn({ data: hashesRef.current });
      if (!keyRes.ok) throw new Error("no-key");
      const subject = `Re: ${messages?.[0]?.subject ?? ""}`.trim();
      const forSender = await encryptMessage(
        JSON.stringify({ subject, body: reply }),
        keyRes.publicKeyJwk,
      );
      const forGuest = await encryptWithOtp(
        JSON.stringify({ subject, body: reply }),
        code,
        meta.salt,
      );
      const res = await replyFn({
        data: {
          ...hashesRef.current,
          forSender: { ...forSender, subject },
          forGuest,
        },
      });
      if (!res.ok) throw new Error(res.reason);
      setMessages((prev) => [
        ...(prev ?? []),
        {
          id: crypto.randomUUID(),
          direction: "inbound",
          subject,
          body: reply,
          createdAt: new Date().toISOString(),
        },
      ]);
      setReply("");
      toast.success(t("secure.replySent"));
    } catch {
      toast.error(t("secure.replyFailed"));
    } finally {
      setBusy(false);
    }
  };

  const handleActivate = async () => {
    if (!meta || !hashesRef.current) return;
    if (handleStatus !== "free" || !password || master.length < 8) {
      toast.error(t("secure.activateInvalid"));
      return;
    }
    setBusy(true);
    try {
      const check = await verifySignupChallenge({ data: { token: humanToken } }).catch(() => null);
      // Ogni gettone vale una volta sola.
      setHumanToken("");
      resetTurnstile(humanWidget.current);
      if (!check?.ok) {
        toast.error(t("contact.captcha"));
        return;
      }
      const email = handle + SIGNUP_MAIL_DOMAIN;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw new Error(error.message);
      if (!data.session) {
        toast.success(t("secure.activateConfirm"));
        return;
      }

      const { publicKeyJwk, blob: encryptedPrivateKey } = await createVault(master, hybridKeysEnabled());
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          public_key_jwk: publicKeyJwk,
          encrypted_private_key: encryptedPrivateKey as unknown as never,
        })
        .eq("id", data.session.user.id);
      if (profileError) throw new Error(profileError.message);

      const reencrypted = [];
      for (const m of messages ?? []) {
        const enc = await encryptMessage(
          JSON.stringify({ subject: m.subject, body: m.body }),
          publicKeyJwk,
        );
        reencrypted.push({
          iv: enc.iv,
          ciphertext: enc.ciphertext,
          encryptedAesKey: enc.encryptedAesKey,
          ...(enc.keyId ? { keyId: enc.keyId } : {}),
        });
      }
      await importFn({ data: { ...hashesRef.current, messages: reencrypted } });
      toast.success(t("secure.activated"));
      navigate({ to: "/mailcripty", replace: true });
    } catch (e) {
      toast.error(t("secure.activateFailed"), {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-4">
          <Logo size={36} withWordmark tagline />
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <Lock className="size-3" /> end-to-end (e2ee)
          </span>
        </div>
      </header>

      <main className="grid-lines flex-1">
        <div className="mx-auto w-full max-w-3xl px-6 py-12">
          {loading ? (
            <p className="font-mono text-sm text-muted-foreground">{t("secure.loading")}</p>
          ) : !meta ? (
            <div className="rounded-xl border border-border bg-surface-raised p-8 text-center">
              <h1 className="font-mono text-xl font-bold">{t("secure.expiredTitle")}</h1>
              <p className="mt-3 text-sm text-muted-foreground">{t("secure.expiredDesc")}</p>
            </div>
          ) : !messages ? (
            <div className="rounded-xl border border-border bg-surface-raised p-8">
              <h1 className="font-mono text-2xl font-bold">{t("secure.title")}</h1>
              <p className="mt-3 text-sm text-muted-foreground">
                {t("secure.from")}: <strong className="text-foreground">{meta.senderAddress}</strong>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("secure.expires")}: {new Date(meta.expiresAt).toLocaleDateString()}
              </p>
              <p className="mt-5 text-sm text-muted-foreground">{t("secure.codeHint")}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder={t("secure.codePlaceholder")}
                  className="max-w-56 font-mono uppercase tracking-[0.3em]"
                  autoComplete="one-time-code"
                />
                <Button variant="gold" onClick={handleOpen} disabled={busy || !otp.trim()}>
                  <KeyRound className="size-4" /> {t("secure.open")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-xl border border-success/40 bg-surface-raised p-4">
                <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-success">
                  <ShieldCheck className="size-4" /> {t("secure.decrypted")}
                </p>
              </div>

              {messages.map((m) => (
                <article
                  key={m.id}
                  className={`rounded-xl border p-6 ${
                    m.direction === "outbound"
                      ? "border-border bg-surface-raised"
                      : "border-primary/40 bg-surface"
                  }`}
                >
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {m.direction === "outbound" ? meta.senderAddress : meta.recipientEmail} ·{" "}
                    {new Date(m.createdAt).toLocaleString()}
                  </p>
                  {m.subject ? (
                    <div className="flex items-center gap-1.5">
                      <p className="shrink-0 text-sm font-semibold text-foreground">Oggetto</p>
                      <h2 className="min-w-0 flex-1 rounded-lg border-2 border-primary bg-background px-3 py-1.5 text-sm font-medium text-foreground">
                        {m.subject}
                      </h2>
                    </div>
                  ) : null}
                  <MailBodyText
                    text={m.body}
                    className="mt-2 whitespace-pre-wrap text-sm leading-relaxed"
                  />
                </article>
              ))}

              <div className="rounded-xl border border-border bg-surface-raised p-6">
                <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em]">
                  {t("secure.replyTitle")}
                </h2>
                {attachments.length > 0 && (
                  <section className="mb-5 rounded-lg border border-border/60 bg-background/40 p-3" aria-label="Allegati">
                    <h3 className="flex items-center gap-2 text-sm font-semibold"><Paperclip className="size-4 text-primary" /> Allegati</h3>
                    <ul className="mt-3 space-y-2">
                      {attachments.map((attachment) => (
                        <li key={attachment.id} className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate">{attachment.filename}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(attachment.plain_size_bytes)}</span>
                          <Button type="button" variant="secondary" size="sm" onClick={() => void handleAttachmentDownload(attachment)}>
                            <Download className="size-3.5" /> Scarica
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={5}
                  className="mt-3"
                  placeholder={t("secure.replyPlaceholder")}
                />
                <Button
                  className="mt-3"
                  variant="gold"
                  onClick={handleReply}
                  disabled={busy || !reply.trim()}
                >
                  <Send className="size-4" /> {t("secure.replySend")}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-surface p-6">
                <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em]">
                  {t("secure.activateTitle")}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{t("secure.activateDesc")}</p>
                {!showActivate ? (
                  <Button className="mt-4" variant="secondary" onClick={() => setShowActivate(true)}>
                    {t("secure.activateCta")}
                  </Button>
                ) : (
                  <div className="mt-4 space-y-4">
                    <HandleField
                      value={handle}
                      onChange={setHandle}
                      status={handleStatus}
                      onStatusChange={setHandleStatus}
                    />
                    <PasswordField value={password} onChange={setPassword} mode="signup" />
                    <div>
                      <label className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
                        {t("secure.masterLabel")}
                      </label>
                      <Input
                        type="password"
                        value={master}
                        onChange={(e) => setMaster(e.target.value)}
                        className="mt-2"
                        autoComplete="new-password"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">{t("secure.masterHint")}</p>
                    </div>
                    <TurnstileWidget onToken={setHumanToken} onWidget={(id) => (humanWidget.current = id)} />
                    <Button variant="gold" onClick={handleActivate} disabled={busy || (TURNSTILE_ENABLED && !humanToken)}>
                      {t("secure.activateConfirmCta")}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
