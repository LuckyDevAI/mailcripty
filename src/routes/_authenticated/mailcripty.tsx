import { searchIndexEligible } from "@/lib/search-index-policy";
import { BLOCKED_ATTACHMENT_MESSAGE, isBlockedAttachment } from "@/lib/attachment-policy";
import { getSharedAliasPeers, storeSharedSentCopies, getSharedAliasDeliveryKey, sendSharedAliasEncryptedMessage } from "@/lib/shared-aliases.functions";
import { scheduledHoldLabel } from "@/lib/mail-cron-rules";
import { TrialGateBanner } from "@/components/mail/TrialGateBanner";
import { RecipientInput } from "@/components/mail/RecipientInput";
import { openSearchIndex, type SearchIndex } from "@/lib/searchIndex";
import { SearchIndexIndicator } from "@/components/mail/SearchIndexIndicator";
import { RecoveryKitDialog } from "@/components/security/RecoveryKitDialog";
import { useSpamFilter } from "@/spam-filter/useSpamFilter";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lookupRecipientAddress } from "@/lib/directory.functions";
import { ownMailStatePatch, withOwnMailState, type MailState } from "@/lib/mail-state";
import { canonicalMailAddress, isMailCriptyAddress } from "@/lib/site-edition";
import { useSiteEdition } from "@/lib/site-edition-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ComposerMessageField } from "@/components/mail/ComposerMessageField";
import { toast } from "sonner";
import {
  changeVaultPassword,
  createVault,
  decryptMessage,
  messageEnvelope,
  decryptPrivateKey,
  encryptMessage,
  generateRecoveryCode,
  rewrapPrivateKey,
  normalizeRecoveryCode,
  type EncryptedBlob,
  type EncryptedMessage,
} from "@/lib/crypto";
import { takeStagedRecoveryCode, unlockVaultKey, upgradeToHybrid } from "@/lib/vault-unlock";
import { hybridKeysEnabled } from "@/lib/hybrid-rollout";
import { mlKemKeyOf } from "@/lib/hybrid-kem";
import { proveVaultUnlock, revokeVaultUnlock } from "@/lib/vault-proof";
import { ensureSharedAliasKeys, withSharedKeys } from "@/lib/shared-alias-keys";
import { useKeyFingerprint } from "@/hooks/useKeyFingerprint";
import {
  Archive,
  CalendarDays,
  MessageCircle,
  ChevronDown,
  Clock,
  CornerDownLeft,
  Copy,
  Download,
  FolderPlus,

  Forward,
  Inbox,
  KeyRound,
  Settings,
  Loader2,
  LockKeyhole,
  LogOut,
  Paperclip,
  Reply,
  ReplyAll,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,

  Star,
  Trash2,
  Undo2,
  Unlock,
  Users,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFolders } from "@/hooks/useFolders";
import { useContacts } from "@/hooks/useContacts";
import { useDrafts } from "@/hooks/useDrafts";
import { useMailSettings } from "@/hooks/useMailSettings";
import {
  downloadAttachment,
  formatBytes,
  uploadEncryptedAttachment,
  decryptAttachmentFile,
  decryptAttachmentMetadata,
  uploadSecureAttachment,
  MAX_ATTACHMENT_COUNT,
  type AttachmentRow,
} from "@/lib/attachments";
import { cn } from "@/lib/utils";
import { DEFAULT_SECURE_LINK_EXPIRY_DAYS, PLAN_LIMITS, SECURE_LINK_EXPIRY_DAYS, type SecureLinkExpiryDays } from "@/lib/plan-limits";
import { AttachmentPreview } from "@/components/mail/AttachmentPreview";
import { MessageActionsMenu } from "@/components/mail/MessageActionsMenu";
import { MailReadingActions } from "@/components/mail/MailReadingActions";
import { mailNeighbours } from "@/lib/mail-navigation";
import { EmailToCalendarDialog } from "@/components/mail/EmailToCalendarDialog";
import { MailRulesSection } from "@/components/mail/MailRulesSection";
import { MailHtmlBody } from "@/components/mail/MailHtmlBody";
import { useMailImageSenders } from "@/hooks/useMailImageSenders";
import { useRulesText } from "@/lib/i18n-rules";

import { RevealPasswordInput } from "@/components/auth/RevealPasswordInput";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AccountMenu } from "@/components/account/AccountMenu";
import { usePlan } from "@/hooks/usePlan";
import {
  enrollPasskey,
  hasPasskey,
  isPlatformAuthenticatorAvailable,
  removePasskey,
  unlockWithPasskey,
} from "@/lib/passkey";
import {
  VAULT_SESSION_HOURS,
  clearVaultSession,
  readVaultSession,
  saveVaultSession,
} from "@/lib/vaultSession";
import { Fingerprint, AlertTriangle, Mail, Maximize2, Minimize2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sendExternalMail } from "@/lib/external-mail.functions";
import { listMySenderAddresses } from "@/lib/org.functions";
import { createSecureThread, finalizeSecureThread, discardSecureThread } from "@/lib/secure-share.functions";
import {
  encryptWithOtp,
  generateOtp,
  generateSalt,
  generateShareToken,
  otpFingerprint,
  secureLink,
  tokenFingerprint,
} from "@/lib/secureShare";
import { reportSpam, reportNotSpam } from "@/lib/spam.functions";
import { useSpamGuard } from "@/hooks/useSpamGuard";
import { readableMailContent } from "@/lib/mail-content";
import {
  MailTranslateProvider,
  MailTranslatedBody,
} from "@/components/mail/MailTranslate";




export const Route = createFileRoute("/_authenticated/mailcripty")({
  head: () => ({
    meta: [
      { title: "Cassetta Postale — MAILCRIPTY" },
      {
        name: "description",
        content: "Leggi e invia messaggi cifrati end-to-end. Le chiavi restano nel tuo browser.",
      },
      { property: "og:title", content: "Cassetta Postale — MAILCRIPTY" },
      {
        property: "og:description",
        content: "Posta cifrata end-to-end: sblocca la cassetta postale con la Master Password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { to?: string | undefined } => ({
    to: typeof search['to'] === "string" ? (search['to'] as string) : undefined,
  }),
  component: MailPage,
});

type Profile = {
  id: string;
  email: string;
  public_key_jwk: string | null;
  encrypted_private_key: EncryptedBlob | null;
  recovery_encrypted_private_key?: EncryptedBlob | null;
};

type MessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_email: string;
  recipient_email: string;
  iv: string | null;
  ciphertext: string | null;
  encrypted_aes_key: string | null;
  is_encrypted: boolean;
  direction: string;
  plain_subject: string | null;
  plain_body: string | null;
  external_address: string | null;
  sender_iv: string | null;
  sender_ciphertext: string | null;
  sender_encrypted_aes_key: string | null;
  key_id: string | null;
  sender_key_id: string | null;
  read_at: string | null;
  created_at: string;
  folder_id: string | null;
  is_starred: boolean;
  deleted_at: string | null;
  sender_deleted_at: string | null;
  sender_archived_at: string | null;
  sender_folder_id: string | null;
  sender_is_starred: boolean;
  archived_at: string | null;
  status: string;
  scheduled_at: string | null;
  in_reply_to: string | null;
  thread_id: string | null;
  has_attachments: boolean;
  snoozed_until: string | null;
  is_spam: boolean;
  spam_score: number | null;
  spam_reason: string | null;
  copied_from_message_id: string | null;
};

function MailPage() {
  const navigate = useNavigate();
  const { mailDomain } = useSiteEdition();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const keyFingerprint = useKeyFingerprint(profile?.public_key_jwk);
  // Master Password appena usata per lo sblocco: serve solo a creare il Kit di ripristino mancante.
  const unlockSecretRef = useRef<string | null>(null);
  const hybridUpgradeRef = useRef<"idle" | "running" | "done">("idle");
  const applyUpgradedVault = useCallback((blob: EncryptedBlob) => {
    setProfile((p) => (p ? { ...p, encrypted_private_key: blob } : p));
  }, []);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [master, setMaster] = useState("");
  const [masterConfirm, setMasterConfirm] = useState("");
  const [working, setWorking] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [recoverMode, setRecoverMode] = useState(false);
  const [recoverInput, setRecoverInput] = useState("");
  const privateKeyRef = useRef<CryptoKey | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [passkeyReady, setPasskeyReady] = useState(false);
  const [passkeySaved, setPasskeySaved] = useState(false);
  const planInfo = usePlan(userId);
  const search = Route.useSearch();

  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [openTab, setOpenTab] = useState<
    | "inbox"
    | "sent"
    | "drafts"
    | "starred"
    | "scheduled"
    | "snoozed"
    | "spam"
    | "trash"
    | "archive"
  >("inbox");
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState("");
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [rulesFor, setRulesFor] = useState<MessageRow | null>(null);
  const [calendarMessage, setCalendarMessage] = useState<MessageRow | null>(null);
  const rulesTr = useRulesText();

  const folders = useFolders(userId);
  const { contacts } = useContacts(userId);
  const draftStore = useDrafts(userId);
  const { settings } = useMailSettings(userId);
  const imagePreferences = useMailImageSenders(userId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decrypted, setDecrypted] = useState<Record<string, { subject: string; body: string }>>({});
  const decryptedRef = useRef(decrypted);
  decryptedRef.current = decrypted;
  const [attachments, setAttachments] = useState<Record<string, AttachmentRow[]>>({});
  const attachmentMetadataReady = useRef(new Set<string>());
  const [query, setQuery] = useState("");
  // Ricerca effettiva: si aggiorna mentre si digita (con pausa) o subito con Invio/pulsante.
  const [submittedQuery, setSubmittedQuery] = useState("");
  // Ricerca istantanea: applica la query dopo una breve pausa di digitazione (Invio la forza subito).
  useEffect(() => {
    const t = setTimeout(() => setSubmittedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [onlyAttachments, setOnlyAttachments] = useState(false);
  const [to, setTo] = useState("");
  const [toDraft, setToDraft] = useState("");
  const prefilledTo = search.to;
  useEffect(() => {
    if (!prefilledTo) return;
    setTo(prefilledTo);
    setComposeOpen(true);
    void navigate({ to: "/mailcripty", search: {}, replace: true });
    requestAnimationFrame(() => {
      const el = document.getElementById("to") as HTMLInputElement | null;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
    });
  }, [prefilledTo, navigate]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [secureIssued, setSecureIssued] = useState<{ to: string; code: string; link: string; days: number } | null>(null);
  const [secureExpiryDays, setSecureExpiryDays] = useState<SecureLinkExpiryDays>(DEFAULT_SECURE_LINK_EXPIRY_DAYS);
  const [files, setFiles] = useState<File[]>([]);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; threadId: string } | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeFull, setComposeFull] = useState(false);
  const [useSignature, setUseSignature] = useState(true);
  const [sending, setSending] = useState(false);
  const spamGuard = useSpamGuard({ maxSends: 5, windowMs: 60_000 });
  const [moderation, setModeration] = useState<{ suspended: boolean; mail_frozen: boolean } | null>(null);
  const [senderAddresses, setSenderAddresses] = useState<string[]>([]);
  const [fromAddress, setFromAddress] = useState("");
  const [activeAccount, setActiveAccount] = useState("");

  const sendExternal = useServerFn(sendExternalMail);
  const createSecure = useServerFn(createSecureThread);
  const finalizeSecure = useServerFn(finalizeSecureThread);
  const discardSecure = useServerFn(discardSecureThread);
  const markSpam = useServerFn(reportSpam);
  const markNotSpam = useServerFn(reportNotSpam);
  const spamLearner = useSpamFilter(userId);
  const listSenders = useServerFn(listMySenderAddresses);
  const sharedPeers = useServerFn(getSharedAliasPeers);
  const storeSharedCopies = useServerFn(storeSharedSentCopies);
  const sharedDeliveryKey = useServerFn(getSharedAliasDeliveryKey);
  const sendSharedEncrypted = useServerFn(sendSharedAliasEncryptedMessage);
  const isExternalRecipient = Boolean(
    to.trim() && to.includes("@") && !isMailCriptyAddress(to),
  );
  const attachedBytes = files.reduce((s, f) => s + f.size, 0);

  /**
   * Inserisce nuovi allegati: toglie i duplicati e non va oltre
   * MAX_ATTACHMENT_COUNT file. Avvisa quando qualcosa viene scartato.
   */
  const addFiles = (candidates: File[]) => {
    const incoming = candidates.filter((f) => !isBlockedAttachment(f.name, f.type));
    if (incoming.length < candidates.length) {
      toast.error("File non allegato", { description: BLOCKED_ATTACHMENT_MESSAGE });
    }
    if (incoming.length === 0) return;
    const known = new Set(files.map((f) => `${f.name}:${f.size}`));
    const fresh = incoming.filter((f) => !known.has(`${f.name}:${f.size}`));
    const room = MAX_ATTACHMENT_COUNT - files.length;
    if (room <= 0) {
      toast.error(`Hai già ${MAX_ATTACHMENT_COUNT} allegati`, {
        description: "Rimuovine uno per poterne aggiungere altri.",
      });
      return;
    }
    const accepted = fresh.slice(0, room);
    if (accepted.length === 0) {
      toast.error("Nessun nuovo allegato", { description: "Questi file sono già in lista." });
      return;
    }
    if (accepted.length < fresh.length) {
      toast.error(`Massimo ${MAX_ATTACHMENT_COUNT} allegati`, {
        description: `Aggiunti ${accepted.length}, scartati ${fresh.length - accepted.length}.`,
      });
    }
    setFiles([...files, ...accepted]);
  };


  /** Rilegge l'elenco degli indirizzi dell'utente (principale, alias, aziendali). */
  const refreshSenders = useCallback(async () => {
    try {
      const res = await listSenders();
      setSenderAddresses(res.addresses);
    } catch {
      /* elenco invariato in caso di errore temporaneo */
    }
  }, [listSenders]);

  const loadProfile = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id ?? null;
    setUserId(uid);
    if (!uid) return;
    void refreshSenders();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, public_key_jwk, encrypted_private_key, recovery_encrypted_private_key")
      .eq("id", uid)
      .maybeSingle();
    if (error) toast.error("Profilo non caricato", { description: error.message });
    const { data: mod } = await supabase
      .from("account_moderation")
      .select("suspended, mail_frozen")
      .eq("user_id", uid)
      .maybeSingle();
    setModeration(mod ?? null);
    setProfile((data as Profile | null) ?? null);
    setLoadingProfile(false);
  }, [refreshSenders]);

  // Il titolare di alias condivisi prepara le chiavi mancanti o superate all'apertura della posta.
  const hasKeys = Boolean(profile?.public_key_jwk);
  useEffect(() => {
    if (!userId || !hasKeys) return;
    ensureSharedAliasKeys().catch((e) => console.warn("Chiavi degli alias condivisi non aggiornate", e));
  }, [userId, hasKeys]);

  // Reindicizza gli indirizzi: al rientro nella pagina, ogni giorno e quando
  // viene aggiunto un alias (evento "mailcripty:addresses-changed").
  useEffect(() => {
    const run = () => void refreshSenders();
    const onFocus = () => run();
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("mailcripty:addresses-changed", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    const daily = window.setInterval(run, 24 * 60 * 60 * 1000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("mailcripty:addresses-changed", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(daily);
    };
  }, [refreshSenders]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel("aliases-" + userId)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_aliases", filter: `user_id=eq.${userId}` },
        () => void refreshSenders(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, refreshSenders]);



  const [sendHolds, setSendHolds] = useState<Record<string, string>>({});
  const loadMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("id, sender_id, recipient_id, sender_email, recipient_email, iv, ciphertext, encrypted_aes_key, is_encrypted, direction, plain_subject, plain_body, external_address, sender_iv, sender_ciphertext, sender_encrypted_aes_key, key_id, sender_key_id, read_at, created_at, folder_id, is_starred, deleted_at, archived_at, status, scheduled_at, in_reply_to, thread_id, has_attachments, snoozed_until, is_spam, spam_score, spam_reason, copied_from_message_id, sender_deleted_at, sender_archived_at, sender_folder_id, sender_is_starred")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Messaggi non caricati", { description: error.message });
      return;
    }
    setMessages(((data as MessageRow[]) ?? []).map((row) => withOwnMailState(row, userId)));
    // Motivi degli invii programmati in sospeso: leggibili solo dall'autore.
    const { data: holds } = await supabase.from("scheduled_send_holds").select("message_id, reason");
    setSendHolds(Object.fromEntries((holds ?? []).map((hold) => [hold.message_id, hold.reason])));
  }, [userId]);

  const loadAttachments = useCallback(async () => {
    const { data } = await supabase
      .from("attachments")
      .select(
        "id, message_id, owner_id, recipient_id, storage_path, filename, mime_type, size_bytes, plain_size_bytes, iv, key_for_recipient, key_for_sender, content_id, encryption_version, cipher_id, encrypted_metadata, nonce_prefix, chunk_count, expires_at",
      );
    const grouped: Record<string, AttachmentRow[]> = {};
    for (const row of (data as AttachmentRow[] | null) ?? []) {
      if (!row.message_id) continue;
      (grouped[row.message_id] ??= []).push(row);
    }
    setAttachments(grouped);
  }, []);


  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    void isPlatformAuthenticatorAvailable().then(setPasskeyReady);
  }, []);

  useEffect(() => {
    if (userId) setPasskeySaved(hasPasskey(userId));
  }, [userId]);

  const unlockVault = useCallback(
    async (secret: string, remember = true) => {
      if (!profile?.encrypted_private_key || !userId) return false;
      privateKeyRef.current = await unlockVaultKey(
        userId,
        profile.encrypted_private_key,
        secret,
        applyUpgradedVault,
      );
      unlockSecretRef.current = secret;
      setUnlocked(true);
      if (remember && userId) saveVaultSession(userId, secret);
      return true;
    },
    [profile, userId, applyUpgradedVault],
  );

  // Ripristino automatico della sessione cassetta postale (max 3 ore)
  useEffect(() => {
    if (unlocked || !userId || !profile?.encrypted_private_key) return;
    const saved = readVaultSession(userId);
    if (!saved) return;
    let cancelled = false;
    void (async () => {
      try {
        const key = await unlockVaultKey(
          userId,
          profile.encrypted_private_key!,
          saved.secret,
          applyUpgradedVault,
        );
        if (cancelled || !readVaultSession(userId)) return;
        privateKeyRef.current = key;
        unlockSecretRef.current = saved.secret;
        setUnlocked(true);
      } catch {
        clearVaultSession();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [unlocked, userId, profile]);

  // Blocco automatico allo scadere delle 3 ore
  useEffect(() => {
    if (!unlocked || !userId) return;
    const saved = readVaultSession(userId);
    const lockExpired = () => {
      if (!readVaultSession(userId)) {
        clearVaultSession();
        void revokeVaultUnlock();
        privateKeyRef.current = null;
        unlockSecretRef.current = null;
        setDecrypted({});
        setUnlocked(false);
        toast.info("Cassetta Postale bloccata", {
          description: "Per sicurezza la Master Password va reinserita.",
        });
      }
    };
    if (!saved) {
      lockExpired();
      return;
    }
    let timer = window.setTimeout(lockExpired, Math.max(0, saved.expiresAt - Date.now()));
    const onResume = () => lockExpired();
    const onChange = () => {
      window.clearTimeout(timer);
      const s = readVaultSession(userId);
      if (!s) return lockExpired();
      timer = window.setTimeout(lockExpired, Math.max(0, s.expiresAt - Date.now()));
    };
    window.addEventListener("focus", onResume);
    window.addEventListener("mailcripty-vault-lock-changed", onChange);
    document.addEventListener("visibilitychange", onResume);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", onResume);
      window.removeEventListener("mailcripty-vault-lock-changed", onChange);
      document.removeEventListener("visibilitychange", onResume);
    };
  }, [unlocked, userId]);


  const handlePasskeyUnlock = async () => {
    if (!userId) return;
    setWorking(true);
    try {
      const secret = await unlockWithPasskey(userId);
      const ok = await unlockVault(secret);
      if (!ok) throw new Error("Cassetta Postale non disponibile su questo account.");
      setMaster("");
      toast.success("Cassetta Postale sbloccata con passkey");
    } catch (e) {
      toast.error("Sblocco con passkey non riuscito", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setWorking(false);
    }
  };

  const handlePasskeyEnroll = async () => {
    if (!userId || !profile?.encrypted_private_key) return;
    if (master.length < 8) {
      toast.error("Inserisci la Master Password per collegarla alla passkey");
      return;
    }
    setWorking(true);
    try {
      // verifica che la Master Password sia corretta prima di legarla alla passkey
      await decryptPrivateKey(profile.encrypted_private_key, master);
      await enrollPasskey({ userId, email: profile.email ?? "", master });
      setPasskeySaved(true);
      toast.success("Passkey attivata", {
        description: "Da ora puoi sbloccare la cassetta postale con Windows Hello o la tua chiave di sicurezza.",
      });
    } catch (e) {
      toast.error("Attivazione passkey non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setWorking(false);
    }
  };

  const handlePasskeyRemove = () => {
    if (!userId) return;
    removePasskey(userId);
    setPasskeySaved(false);
    toast.success("Passkey rimossa da questo dispositivo");
  };

  useEffect(() => {
    if (!unlocked) return;
    void loadMessages();
    void loadAttachments();
    const channel = supabase
      .channel("mailcripty-messages")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        void loadMessages();
        void loadAttachments();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "attachments" }, () => {
        void loadAttachments();
      })
      .subscribe();
    // Rete di sicurezza: nelle app desktop/wrapper (es. Singlebox) il canale
    // in tempo reale può cadere in silenzio dopo sospensione o cambio rete.
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      void loadMessages();
      void loadAttachments();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    const poll = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [unlocked, loadMessages, loadAttachments]);


  useEffect(() => {
    if (!unlocked || !userId || !privateKeyRef.current) return;
    const pending = Object.values(attachments).flat().filter((row) =>
      row.encryption_version === 2 && row.encrypted_metadata && !attachmentMetadataReady.current.has(row.id),
    );
    if (pending.length === 0) return;
    let cancelled = false;
    void Promise.all(pending.map(async (row) => {
      try {
        const metadata = await decryptAttachmentMetadata(row, userId, privateKeyRef.current!);
        return { id: row.id, metadata };
      } catch {
        attachmentMetadataReady.current.add(row.id);
        return null;
      }
    })).then((results) => {
      if (cancelled) return;
      const byId = new Map(results.flatMap((result) => result ? [[result.id, result.metadata] as const] : []));
      for (const id of byId.keys()) attachmentMetadataReady.current.add(id);
      if (byId.size === 0) return;
      setAttachments((current) => Object.fromEntries(Object.entries(current).map(([messageId, rows]) => [
        messageId,
        rows.map((row) => {
          const metadata = byId.get(row.id);
          return metadata ? { ...row, filename: metadata.name, mime_type: metadata.mime, plain_size_bytes: metadata.size } : row;
        }),
      ])));
    });
    return () => { cancelled = true; };
  }, [attachments, unlocked, userId]);

  const hasVault = Boolean(profile?.public_key_jwk && profile?.encrypted_private_key);

  const handleCreateVault = async () => {
    if (master.length < 8) {
      toast.error("La Master Password deve avere almeno 8 caratteri");
      return;
    }
    if (master !== masterConfirm) {
      toast.error("Le due Master Password non coincidono");
      return;
    }
    setWorking(true);
    try {
      const vault = await createVault(master, hybridKeysEnabled());
      const publicKeyJwk = vault.publicKeyJwk;
      const encryptedPrivateKey = vault.blob;
      const { error } = await supabase
        .from("profiles")
        .update({
          public_key_jwk: publicKeyJwk,
          encrypted_private_key: encryptedPrivateKey as unknown as never,
        })
        .eq("id", userId!);
      if (error) throw new Error(error.message);
      await proveVaultUnlock(vault.privateKey);
      privateKeyRef.current = vault.privateKey;
      unlockSecretRef.current = master;
      if (userId) saveVaultSession(userId, master);
      setProfile((p) =>
        p ? { ...p, public_key_jwk: publicKeyJwk, encrypted_private_key: encryptedPrivateKey } : p,
      );
      setMaster("");
      setMasterConfirm("");
      setUnlocked(true);
      toast.success("Chiavi generate", { description: "La chiave privata è cifrata sul server." });
    } catch (e) {
      toast.error("Generazione chiavi fallita", {
        description: e instanceof Error ? e.message : "Errore sconosciuto",
      });
    } finally {
      setWorking(false);
    }
  };

  const handleUnlock = async () => {
    if (!profile?.encrypted_private_key || !userId) return;
    setWorking(true);
    try {
      privateKeyRef.current = await unlockVaultKey(
        userId,
        profile.encrypted_private_key,
        master,
        applyUpgradedVault,
      );
      unlockSecretRef.current = master;
      saveVaultSession(userId, master);
      setMaster("");
      setUnlocked(true);
    } catch {
      toast.error("Master Password errata");
    } finally {
      setWorking(false);
    }
  };

  // Recovery Kit obbligatorio: se manca la copia di ripristino, la genera e la mostra.
  useEffect(() => {
    if (!unlocked || !userId || !profile?.encrypted_private_key) return;
    if (recoveryCode || !privateKeyRef.current) return;
    const pendingKey = `mc-recovery-pending-${userId}`;
    if (hybridUpgradeRef.current === "running") return;
    const staged = takeStagedRecoveryCode(userId, profile.recovery_encrypted_private_key);
    if (staged) window.localStorage.setItem(pendingKey, staged);
    const oldBlob = profile.encrypted_private_key;
    const current = unlockSecretRef.current;
    // Protezione dai computer quantistici: aggiunge ML-KEM e rinnova il Kit nello stesso passaggio.
    if (
      current && hybridUpgradeRef.current === "idle" && hybridKeysEnabled() &&
      profile.public_key_jwk && !mlKemKeyOf(profile.public_key_jwk)
    ) {
      hybridUpgradeRef.current = "running";
      void upgradeToHybrid(userId, oldBlob, current)
        .then((next) => {
          hybridUpgradeRef.current = "done";
          if (!next) {
            void loadProfile();
            return;
          }
          if (privateKeyRef.current) privateKeyRef.current = next.privateKey;
          setProfile((p) => p ? {
            ...p,
            public_key_jwk: next.publicKeyJwk,
            encrypted_private_key: next.blob,
            recovery_encrypted_private_key: next.recoveryBlob,
          } : p);
          toast.success("Cifratura aggiornata", {
            description: "I nuovi messaggi sono protetti anche contro i futuri computer quantistici. Conserva il nuovo Kit di ripristino.",
          });
        })
        .catch((e) => {
          hybridUpgradeRef.current = "done";
          console.error("Chiave ibrida non creata", e);
          void loadProfile();
        });
      return;
    }
    // Se un kit era stato generato ma mai confermato (pagina chiusa/ricaricata), riproponilo.
    const pending = window.localStorage.getItem(pendingKey);
    if (pending) {
      setRecoveryCode(pending);
      return;
    }
    const secret = unlockSecretRef.current;
    if (profile.recovery_encrypted_private_key) {
      unlockSecretRef.current = null;
      return;
    }
    if (!secret) return;
    const vaultBlob = profile.encrypted_private_key;
    void (async () => {
      try {
        const code = generateRecoveryCode();
        const blob = await rewrapPrivateKey(vaultBlob, secret, normalizeRecoveryCode(code));
        // Salva prima il codice in locale: se la pagina si chiude, al rientro viene riproposto.
        window.localStorage.setItem(pendingKey, code);
        const { error } = await supabase
          .from("profiles")
          .update({ recovery_encrypted_private_key: blob } as never)
          .eq("id", userId);
        if (error) throw new Error(error.message);
        setProfile((p) => (p ? { ...p, recovery_encrypted_private_key: blob } : p));
        setRecoveryCode(code);
      } catch (e) {
        console.error("Recovery kit non creato", e);
      }
    })();
  }, [unlocked, userId, profile, recoveryCode, loadProfile]);

  const handleRecover = async () => {
    const blob = profile?.recovery_encrypted_private_key;
    if (!blob || !userId) {
      toast.error("Nessun kit di ripristino per questo account");
      return;
    }
    if (master.length < 8 || master !== masterConfirm) {
      toast.error("Nuova Master Password: almeno 8 caratteri e uguale nei due campi");
      return;
    }
    setWorking(true);
    try {
      const { blob: encrypted, privateKey: key } = await changeVaultPassword(
        blob,
        normalizeRecoveryCode(recoverInput),
        master,
      );
      const { error } = await supabase
        .from("profiles")
        .update({ encrypted_private_key: encrypted as unknown as never })
        .eq("id", userId);
      if (error) throw new Error(error.message);
      if (hasPasskey(userId)) removePasskey(userId);
      await proveVaultUnlock(key);
      privateKeyRef.current = key;
      saveVaultSession(userId, master);
      setProfile((p) => (p ? { ...p, encrypted_private_key: encrypted } : p));
      setMaster("");
      setMasterConfirm("");
      setRecoverInput("");
      setRecoverMode(false);
      setUnlocked(true);
      toast.success("Master Password reimpostata", { description: "Le tue email sono intatte." });
    } catch {
      toast.error("Codice di ripristino errato");
    } finally {
      setWorking(false);
    }
  };

  const handleLock = async () => {
    clearVaultSession();
    privateKeyRef.current = null;
    unlockSecretRef.current = null;
    setDecrypted({});
    setMessages([]);
    setUnlocked(false);
    await revokeVaultUnlock();
  };

  const handleSignOut = async () => {
    await handleLock();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  const resetComposer = () => {
    setTo("");
    setToDraft("");
    setSubject("");
    setBody("");
    setScheduledAt("");
    setFiles([]);
    setReplyTo(null);
    if (draftId) void draftStore.remove(draftId);
    setDraftId(null);
    setComposeOpen(false);
  };

  const withSignature = (text: string) =>
    useSignature && settings.signature_enabled && settings.signature.trim()
      ? `${text}\n\nKind regards.\n${settings.signature.trim()}`
      : text;

  // Domini scritti male che vanno corretti automaticamente in mailcripty.com
  const DOMAIN_TYPOS = [
    "mailcrpty.com",
    "mailcripty.con",
    "mailcripty.cm",
    "mailcritpy.com",
    "mailcrypty.com",
    "mailcipty.com",
    "maicripty.com",
    "mailcriptycom",
    "mailcripty.co",
  ];

  const fixDomain = (address: string) => {
    const at = address.lastIndexOf("@");
    if (at < 0) return address;
    const local = address.slice(0, at);
    const domain = address.slice(at + 1);
    return DOMAIN_TYPOS.includes(domain) ? `${local}@mailcripty.com` : address;
  };

  const parseRecipients = (raw: string) =>
    raw
      .split(/[;,]/)
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean)
      .map((v) => (v.includes("@") ? v : `${v}${mailDomain}`))
      .map(fixDomain);


  const committedTo = to;
  const handleSend = async (mode: "encrypted" | "plain") => {
    // Include an address still being typed (not yet turned into a chip).
    const to = [committedTo, toDraft.trim()].filter(Boolean).join(", ");
    if (moderation?.suspended || moderation?.mail_frozen) {
      toast.error(
        moderation.suspended ? "Account sospeso" : "Casella congelata",
        { description: "Contatta l'assistenza: l'invio è temporaneamente disabilitato." },
      );
      return;
    }
    if (!to || !subject || !body) {
      toast.error("Compila destinatario, oggetto e messaggio");
      return;
    }
    const recipients = parseRecipients(to);
    const invalid = recipients.filter(
      (r) => !/^[^\s@]+@[^\s@.]+\.[^\s@]+$/.test(r) || r.length > 255,
    );
    if (recipients.length === 0 || invalid.length > 0) {
      toast.error("Indirizzo destinatario non valido", {
        description: invalid.length
          ? `Controlla: ${invalid.join(", ")}`
          : "Usa un indirizzo completo, ad esempio info@dominio.com",
      });
      return;
    }
    if (mode === "encrypted" && scheduledAt && recipients.some((r) => !isMailCriptyAddress(r))) {
      toast.error("L'invio cifrato verso indirizzi esterni non può essere programmato", {
        description: "Rimuovi la data di invio oppure scegli Invia senza cifratura.",
      });
      return;
    }
    if (mode === "plain" &&
      !window.confirm("Inviare senza cifratura? Il contenuto sarà leggibile dal servizio e dal destinatario.")) return;
    const attachmentLimitBytes = mode === "encrypted"
      ? PLAN_LIMITS[planInfo.tier].encryptedAttachmentBytes
      : PLAN_LIMITS[planInfo.tier].externalAttachmentBytes;
    if (attachedBytes > attachmentLimitBytes) {
      toast.error("Allegati troppo pesanti", {
        description: `Il limite del tuo piano è ${Math.round(attachmentLimitBytes / 1024 / 1024)} MB per messaggio.`,
      });
      return;
    }
    const rate = spamGuard.checkRate();
    if (!rate.allowed) {
      toast.error("Troppi invii ravvicinati", {
        description: `Riprova tra ${rate.retryInSeconds} secondi.`,
      });
      return;
    }
    const guard = spamGuard.evaluate({ to, subject, body });
    if (guard.blocked) {
      toast.error("Messaggio bloccato dal filtro antispam", {
        description: guard.reasons.slice(0, 2).join(" · "),
      });
      return;
    }
    if (guard.suspicious) {
      toast.warning("Contenuto potenzialmente segnalabile come spam", {
        description: guard.reasons.slice(0, 2).join(" · "),
      });
    }
    spamGuard.recordSend();
    setSending(true);
    try {
      for (const address of recipients) {
        await sendToOne(address, mode);
      }
    } finally {
      setSending(false);
    }
  };

  const sendToOne = async (recipientAddress: string, mode: "encrypted" | "plain") => {
    try {
      const finalBody = withSignature(body);
      const { recipient } = await lookupRecipientAddress({
        data: { address: recipientAddress },
      });
      const scheduleIso =
        scheduledAt && new Date(scheduledAt) > new Date()
          ? new Date(scheduledAt).toISOString()
          : null;
      if (!recipient && mode === "encrypted" && !scheduleIso) {
        // Cassetta sicura: testo e allegati restano cifrati; l'email porta solo il link.
        const shareToken = generateShareToken();
        const code = generateOtp();
        const salt = generateSalt();
        const link = secureLink(shareToken);
        const [tokenHash, otpHash] = await Promise.all([
          tokenFingerprint(shareToken),
          otpFingerprint(code, salt),
        ]);
        const bodyBlob = await encryptWithOtp(finalBody, code, salt);
        const subjectBlob = await encryptWithOtp(subject, code, salt);
        const res = await createSecure({
          data: {
            to: recipientAddress,
            tokenHash,
            ...(fromAddress ? { from: fromAddress } : {}),
            otpHash,
            salt,
            link,
            body: bodyBlob,
            subject: subjectBlob,
            expiryDays: secureExpiryDays,
            deferNotice: files.length > 0,
          },
        });
        let sent = res.sent;
        try {
          for (const file of files) {
            const uploaded = await uploadSecureAttachment({ file, threadId: res.id, otp: code, salt });
            if (uploaded.error) throw new Error(uploaded.error);
          }
          if (files.length > 0) {
            const finalized = await finalizeSecure({ data: { threadId: res.id, tokenHash, link } });
            sent = finalized.sent;
          }
        } catch (error) {
          await discardSecure({ data: { threadId: res.id } }).catch(() => undefined);
          throw error;
        }
        resetComposer();
        if (sent) {
          setSecureIssued({ to: recipientAddress, code, link, days: secureExpiryDays });
          toast.success("Messaggio protetto inviato", {
            description: "Comunica il codice di accesso al destinatario su un altro canale.",
          });
        } else {
          toast.error("Destinatario bloccato", {
            description: "L'indirizzo ha rifiutato le nostre email in precedenza.",
          });
        }
        void planInfo.refresh();
        return;
      }
      if (!recipient) {
        // Destinatario esterno: invio in chiaro con avviso di non criptatura.
        if (files.length > 0) {
          toast.warning("Allegati non inviati", {
            description:
              "Verso indirizzi esterni l'email viaggia in chiaro: gli allegati cifrati non vengono inviati.",
          });
        }
        const res = await sendExternal({
          data: {
            to: recipientAddress,
            subject,
            body: finalBody,
            scheduledAt: scheduleIso,
            ...(fromAddress ? { from: fromAddress } : {}),
          },
        });
        resetComposer();
        if ((res as { scheduled?: boolean }).scheduled) {
          toast.success("Email programmata", {
            description: `Partirà il ${new Date(scheduleIso!).toLocaleString("it-IT")} in chiaro.`,
          });
        } else if (res.sent) {
          toast.warning("Email inviata NON CIFRATA", {
            description: "Il destinatario non è su MailCripty: il messaggio è partito in chiaro con l'avviso in rosso.",
          });
        } else {
          toast.error("Destinatario bloccato", {
            description: "L'indirizzo ha rifiutato le nostre email in precedenza.",
          });
        }
        void loadMessages();
        void planInfo.refresh();
        return;
      }
      if (mode === "plain") {
        if (files.length > 0 && !recipient.public_key_jwk) {
          throw new Error("Il destinatario non ha ancora le chiavi necessarie per gli allegati.");
        }
        const { data: inserted, error: insertError } = await supabase.from("messages").insert({
          sender_id: userId,
          recipient_id: recipient.id,
          sender_email: fromAddress && senderAddresses.includes(fromAddress)
            ? fromAddress : profile?.email ?? "",
          recipient_email: recipient.email,
          is_encrypted: false,
          plain_subject: subject,
          plain_body: finalBody,
          status: scheduleIso ? "scheduled" : "sent",
          scheduled_at: scheduleIso,
          in_reply_to: replyTo?.id ?? null,
          thread_id: replyTo?.threadId ?? null,
          has_attachments: files.length > 0,
        }).select("id").single();
        if (insertError) throw new Error(insertError.message);
        for (const file of files) {
          if (!userId || !recipient.public_key_jwk) break;
          const { error: upError } = await uploadEncryptedAttachment({
            file, userId, messageId: inserted.id, recipientId: recipient.id,
            recipientPublicKeyJwk: recipient.public_key_jwk,
            senderPublicKeyJwk: profile?.public_key_jwk ?? null,
          });
          if (upError) toast.error(`Allegato "${file.name}" non caricato`, { description: upError });
        }
        resetComposer();
        toast.warning(scheduleIso ? "Messaggio non cifrato programmato" : "Messaggio inviato senza cifratura");
        void loadMessages();
        void loadAttachments();
        void planInfo.refresh();
        return;
      }
      if (!recipient.public_key_jwk) throw new Error("Il destinatario non ha ancora generato le chiavi");
      if (!userId) throw new Error("Accedi prima di inviare");

      const payload = JSON.stringify({ subject, body: finalBody });
      const alias = await sharedDeliveryKey({ data: { address: recipientAddress } });
      if (alias.shared && !alias.publicKeyJwk) {
        throw new Error("L'alias non è ancora pronto a ricevere messaggi cifrati. Riprova più tardi.");
      }
      // Per un alias condiviso si cifra una sola volta, con la chiave dell'alias.
      const recipientKeyJwk = alias.publicKeyJwk ?? recipient.public_key_jwk;
      const forRecipient = await encryptMessage(payload, recipientKeyJwk);
      const forSender = profile?.public_key_jwk
        ? await encryptMessage(payload, profile.public_key_jwk)
        : null;

      const sharedResult = alias.shared
        ? await sendSharedEncrypted({ data: {
            address: recipientAddress,
            ...(fromAddress ? { from: fromAddress } : {}),
            senderBlob: forSender,
            aliasBlob: forRecipient,
            scheduledAt: scheduleIso,
            inReplyTo: replyTo?.id ?? null,
            threadId: replyTo?.threadId ?? null,
            hasAttachments: files.length > 0,
          } })
        : null;
      const { data: inserted, error: insertError } = sharedResult
        ? { data: sharedResult, error: null }
        : await supabase
        .from("messages")
        .insert({
          sender_id: userId,
          recipient_id: recipient.id,
          sender_email:
            fromAddress && senderAddresses.includes(fromAddress)
              ? fromAddress
              : profile?.email ?? "",
          recipient_email: recipient.email,
          iv: forRecipient.iv,
          ciphertext: forRecipient.ciphertext,
          encrypted_aes_key: forRecipient.encryptedAesKey,
          key_id: forRecipient.keyId ?? null,
          sender_iv: forSender?.iv ?? null,
          sender_ciphertext: forSender?.ciphertext ?? null,
          sender_encrypted_aes_key: forSender?.encryptedAesKey ?? null,
          sender_key_id: forSender?.keyId ?? null,
          status: scheduleIso ? "scheduled" : "sent",
          scheduled_at: scheduleIso,
          in_reply_to: replyTo?.id ?? null,
          thread_id: replyTo?.threadId ?? null,
          has_attachments: files.length > 0,
        })
        .select("id, thread_id")
        .single();
      if (insertError) throw new Error(insertError.message);
      if (!inserted) throw new Error("Messaggio non salvato");

      const messageId = inserted.id as string;
      if (!replyTo && !sharedResult) {
        await supabase.from("messages").update({ thread_id: messageId }).eq("id", messageId);
      }

      // Alias condiviso: ogni altro partecipante riceve nella sua posta inviata
      // una copia cifrata con la propria chiave pubblica.
      if (fromAddress && senderAddresses.includes(fromAddress) && !scheduleIso) {
        try {
          const { peers } = await sharedPeers({ data: { address: fromAddress } });
          if (peers.length > 0) {
            const copies = await Promise.all(
              peers.map(async (p) => ({ userId: p.id, blob: await encryptMessage(payload, p.public_key_jwk) })),
            );
            await storeSharedCopies({
              data: { address: fromAddress, recipientEmail: recipient.email, threadId: inserted.thread_id ?? messageId, sourceMessageId: messageId, copies },
            });
          }
        } catch {
          toast.warning("Copia per l'alias condiviso non salvata");
        }
      }

      for (const file of files) {
        const { error: upError } = await uploadEncryptedAttachment({
          file, userId, messageId,
          recipientId: recipient.id, recipientPublicKeyJwk: recipientKeyJwk,
          senderPublicKeyJwk: profile?.public_key_jwk ?? null,
        });
        if (upError) toast.error(`Allegato "${file.name}" non caricato`, { description: upError });
      }

      resetComposer();
      toast.success(
        scheduleIso
          ? `Messaggio cifrato e programmato per il ${new Date(scheduleIso).toLocaleString("it-IT")}`
          : "Messaggio cifrato e inviato",
      );
      void loadMessages();
      void loadAttachments();
      void planInfo.refresh();
    } catch (e) {
      toast.error("Invio non riuscito", {
        description: e instanceof Error ? e.message : "Errore sconosciuto",
      });
    }
  };

  const decryptRow = useCallback(
    async (row: MessageRow): Promise<{ subject: string; body: string } | null> => {
      const pk = privateKeyRef.current;
      if (!pk) return null;
      const isMine = row.sender_id === userId && row.recipient_id !== userId;
      const envelope: EncryptedMessage | null = isMine
        ? row.sender_ciphertext && row.sender_iv && row.sender_encrypted_aes_key
          ? messageEnvelope(row.sender_iv, row.sender_ciphertext, row.sender_encrypted_aes_key, row.sender_key_id)
          : null
        : row.iv && row.ciphertext && row.encrypted_aes_key
          ? messageEnvelope(row.iv, row.ciphertext, row.encrypted_aes_key, row.key_id)
          : null;
      if (!envelope) return null;
      try {
        return JSON.parse(await withSharedKeys(pk, () => decryptMessage(envelope, pk))) as {
          subject: string;
          body: string;
        };
      } catch {
        return null;
      }
    },
    [userId],
  );

  // Indice di ricerca locale cifrato: si apre allo sblocco e ricarica i testi già decifrati.
  const searchIndexRef = useRef<SearchIndex | null>(null);
  const [indexReady, setIndexReady] = useState(false);
  useEffect(() => {
    if (!unlocked || !userId || !profile?.public_key_jwk || !privateKeyRef.current) {
      searchIndexRef.current = null;
      setIndexReady(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const idx = await openSearchIndex(userId, profile.public_key_jwk!, privateKeyRef.current!);
        const saved = await idx.load();
        if (cancelled) return;
        searchIndexRef.current = idx;
        setDecrypted((prev) => ({ ...saved, ...prev }));
        setIndexReady(true);
      } catch (e) {
        console.warn("Indice di ricerca locale non disponibile", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [unlocked, userId, profile?.public_key_jwk]);

  const rememberPlain = useCallback((id: string, plain: { subject: string; body: string }) => {
    setDecrypted((prev) => ({ ...prev, [id]: plain }));
    void searchIndexRef.current?.put(id, plain, messages.find((row) => row.id === id)?.created_at ?? "").catch(() => undefined);
  }, [messages]);

  // Indicizzazione in background dei messaggi cifrati non ancora presenti nell'indice.
  useEffect(() => {
    if (!indexReady) return;
    let cancelled = false;
    void (async () => {
      for (const row of messages) {
        if (cancelled) return;
        if (!row.is_encrypted || !searchIndexEligible(row.created_at) || decryptedRef.current[row.id]) continue;
        const plain = await decryptRow(row);
        if (cancelled) return;
        if (plain) rememberPlain(row.id, plain);
        await new Promise((r) => setTimeout(r, 30));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [indexReady, messages, decryptRow, rememberPlain]);

  const indexProgress = useMemo(() => {
    const enc = messages.filter((m) => m.is_encrypted && searchIndexEligible(m.created_at));
    return { total: enc.length, done: enc.filter((m) => decrypted[m.id]).length };
  }, [messages, decrypted]);

  const handleDecrypt = async (row: MessageRow) => {
    if (!row.is_encrypted) return;
    if (decrypted[row.id] || !privateKeyRef.current) return;
    const plain = await decryptRow(row);
    if (!plain) {
      toast.error("Impossibile decifrare questo messaggio con la tua chiave");
      return;
    }
    rememberPlain(row.id, plain);
    if (row.recipient_id === userId && !row.read_at) {
      await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", row.id);
    }
  };

  // Ricerca locale completa: decifra in memoria tutti i messaggi quando si cerca.
  useEffect(() => {
    if (!unlocked || submittedQuery.trim().length < 2) return;
    let cancelled = false;
    void (async () => {
      const pending = messages.filter((m) => m.is_encrypted && !decrypted[m.id]);
      for (const row of pending) {
        const plain = await decryptRow(row);
        if (cancelled) return;
        if (plain) rememberPlain(row.id, plain);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submittedQuery, unlocked, messages, decryptRow]);

  const openReply = (row: MessageRow, all: boolean, forward: boolean) => {
    const content = row.is_encrypted
      ? decrypted[row.id]
      : readableMailContent(row.plain_subject, row.plain_body);
    if (!content) {
      toast.error("Decifra prima il messaggio per rispondere o inoltrarlo");
      return;
    }
    const others = all
      ? [row.sender_email, row.recipient_email]
          .filter((a) => a && a !== profile?.email)
          .join(", ")
      : row.sender_email;
    setTo(forward ? "" : others);
    setToDraft("");
    setSubject(
      forward
        ? content.subject.startsWith("Fwd:")
          ? content.subject
          : `Fwd: ${content.subject}`
        : content.subject.startsWith("Re:")
          ? content.subject
          : `Re: ${content.subject}`,
    );
    setBody(
      `\n\n----- ${forward ? "Messaggio inoltrato" : "Messaggio originale"} -----\nDa: ${
        row.sender_email
      }\nData: ${new Date(row.created_at).toLocaleString("it-IT")}\n\n${content.body}`,
    );
    setReplyTo(forward ? null : { id: row.id, threadId: row.thread_id ?? row.id });
    setFiles([]);
    const fwdRows = forward ? (attachments[row.id] ?? []) : [];
    if (fwdRows.length > 0) {
      const pk = privateKeyRef.current;
      const uid = userId;
      if (!pk || !uid) {
        toast.error("Sblocca la posta per inoltrare gli allegati");
      } else {
        const tid = toast.loading(`Preparo ${fwdRows.length} allegati da inoltrare…`);
        void Promise.allSettled(fwdRows.map((a) => decryptAttachmentFile(a, uid, pk))).then(
          (res) => {
            const ok = res.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
            setFiles((prev) => [...prev, ...ok].slice(0, MAX_ATTACHMENT_COUNT));
            toast.dismiss(tid);
            if (ok.length < fwdRows.length)
              toast.error(`${fwdRows.length - ok.length} allegati non recuperabili`);
            else toast.success(`${ok.length} allegati aggiunti all'inoltro`);
          },
        );
      }
    }
    setComposeOpen(true);
    window.setTimeout(() => {
      const el = bodyRef.current;
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus();
      el.setSelectionRange(0, 0);
    }, 80);
  };

  const handleDownloadAttachment = async (row: AttachmentRow) => {
    if (!privateKeyRef.current || !userId) return;
    try {
      await downloadAttachment(row, userId, privateKeyRef.current);
    } catch (e) {
      toast.error("Allegato non scaricato", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  // Bozze automatiche: salvataggio cifrato mentre si scrive.
  useEffect(() => {
    if (!unlocked || !profile?.public_key_jwk) return;
    if (!to && !subject && !body) return;
    const timer = setTimeout(() => {
      void draftStore
        .save(
          { to, subject, body },
          profile.public_key_jwk!,
          draftId,
          scheduledAt ? new Date(scheduledAt).toISOString() : null,
        )
        .then((id) => {
          if (id && id !== draftId) setDraftId(id);
        });
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, subject, body, scheduledAt, unlocked, profile?.public_key_jwk]);

  const openDraft = async (id: string) => {
    const row = draftStore.drafts.find((d) => d.id === id);
    if (!row || !row.iv || !row.ciphertext || !row.encrypted_aes_key || !privateKeyRef.current) return;
    try {
      const plain = JSON.parse(
        await decryptMessage(
          messageEnvelope(row.iv, row.ciphertext, row.encrypted_aes_key, row.key_id),
          privateKeyRef.current,
        ),
      ) as { to: string; subject: string; body: string };
      setTo(plain.to);
      setToDraft("");
      setSubject(plain.subject);
      setBody(plain.body);
      setDraftId(id);
      setComposeOpen(true);
      setScheduledAt(row.scheduled_at ? row.scheduled_at.slice(0, 16) : "");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Bozza non leggibile con questa chiave");
    }
  };


  /** Dopo un'azione che toglie il messaggio dall'elenco, apre il successivo. */
  const advanceSelection = (id: string) => {
    setSelectedId((current) => {
      if (current !== id) return current;
      const idx = visible.findIndex((m) => m.id === id);
      if (idx < 0) return null;
      const cur = visible[idx];
      const t = (m?: { created_at?: string | null }) => new Date(m?.created_at ?? 0).getTime();
      const unread = visible
        .filter((m) => m.id !== id && !m.read_at)
        .sort((a, b) => t(a) - t(b));
      if (unread.length) {
        const after = unread.find((m) => t(m) >= t(cur));
        return (after ?? unread[0])?.id ?? null;
      }
      const next = visible[idx + 1] ?? visible[idx - 1] ?? null;
      return next ? next.id : null;
    });
  };

  /** Cestino, archivio, cartella e stella valgono solo per chi li usa, mai per l'altro partecipante. */
  const updateOwnState = async (id: string, patch: Partial<MailState>) => {
    const row = messages.find((m) => m.id === id);
    if (!row) return { error: { message: "Messaggio non disponibile" } };
    return supabase.from("messages").update(ownMailStatePatch(row, userId, patch)).eq("id", id);
  };

  const handleDelete = async (id: string) => {
    const { error } = await updateOwnState(id, { deleted_at: new Date().toISOString() });
    if (error) {
      toast.error("Spostamento nel cestino non riuscito", { description: error.message });
      return;
    }
    advanceSelection(id);
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, deleted_at: new Date().toISOString() } : m)),
    );
  };


  const handleRestore = async (id: string) => {
    const { error } = await updateOwnState(id, { deleted_at: null });
    if (error) {
      toast.error("Ripristino non riuscito", { description: error.message });
      return;
    }
    advanceSelection(id);
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, deleted_at: null } : m)));
  };

  const handleArchive = async (row: MessageRow, archive: boolean) => {
    const now = new Date().toISOString();
    const patch: { archived_at: string | null; read_at?: string | null } = {
      archived_at: archive ? now : null,
    };
    if (archive && row.recipient_id === userId && !row.read_at) patch.read_at = now;
    const { read_at, ...state } = patch;
    const { error } = await supabase
      .from("messages")
      .update({ ...ownMailStatePatch(row, userId, state), ...(read_at ? { read_at } : {}) })
      .eq("id", row.id);
    if (error) {
      toast.error("Archiviazione non riuscita", { description: error.message });
      return;
    }
    advanceSelection(row.id);
    setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, ...patch } : m)));
    toast.success(archive ? "Archiviata e segnata come letta" : "Tolta dall'archivio");
  };




  const handlePurge = async (id: string) => {
    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) {
      toast.error("Eliminazione non riuscita", { description: error.message });
      return;
    }
    advanceSelection(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));

    void planInfo.refresh();
  };

  const handleToggleStar = async (row: MessageRow) => {
    const next = !row.is_starred;
    const { error } = await updateOwnState(row.id, { is_starred: next });
    if (error) {
      toast.error("Modifica non riuscita", { description: error.message });
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, is_starred: next } : m)));
  };

  const handleSetRead = async (row: MessageRow, read: boolean) => {
    const value = read ? new Date().toISOString() : null;
    const { error } = await supabase.from("messages").update({ read_at: value }).eq("id", row.id);
    if (error) {
      toast.error("Stato di lettura non aggiornato", { description: error.message });
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, read_at: value } : m)));
    toast.success(read ? "Segnata come già letta" : "Segnata da leggere");
  };

  const handleReportSpam = async (row: MessageRow, spam: boolean) => {
    try {
      if (spam) await markSpam({ data: { messageId: row.id } });
      else await markNotSpam({ data: { messageId: row.id } });
      {
        const plain = decrypted[row.id];
        spamLearner.reportEmail(
          {
            id: row.id,
            from: row.sender_email || "",
            subject: plain?.subject ?? "",
            body: plain?.body ?? "",
            headers: {},
            receivedAt: new Date(),
          },
          spam,
        );
      }
      advanceSelection(row.id);
      setMessages((prev) =>

        prev.map((m) =>
          m.id === row.id
            ? {
                ...m,
                is_spam: spam,
                spam_score: spam ? 100 : 0,
                spam_reason: spam ? "Segnalato da te" : null,
              }
            : m,
        ),
      );
      if (!spam) {
        const address = (row.sender_email || "").trim().toLowerCase();
        if (address.includes("@") && userId) {
          const { data: existing } = await supabase
            .from("contacts")
            .select("id")
            .eq("user_id", userId)
            .eq("address", address)
            .maybeSingle();
          if (!existing) {
            await supabase.from("contacts").insert({
              user_id: userId,
              display_name: address.split("@")[0] ?? address,
              address,
              notes: "Mittente conosciuto (non è spam)",
            });
          }
        }
      }
      toast.success(
        spam
          ? "Spostata in Spam: il filtro impara dal tuo feedback"
          : "Non è spam: mittente aggiunto alla rubrica",
      );
    } catch (e) {
      toast.error("Segnalazione non riuscita", {
        description: e instanceof Error ? e.message : undefined,
      });
    }
  };

  const handleSnooze = async (row: MessageRow, iso: string | null) => {
    if (iso && new Date(iso).getTime() <= Date.now()) {
      toast.error("Scegli una data e un'ora future");
      return;
    }
    const { error } = await supabase.from("messages").update({ snoozed_until: iso }).eq("id", row.id);
    if (error) {
      toast.error("Rinvio non riuscito", { description: error.message });
      return;
    }
    if (iso) advanceSelection(row.id);
    setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, snoozed_until: iso } : m)));

    toast.success(
      iso ? `Posticipata al ${new Date(iso).toLocaleString("it-IT")}` : "Rinvio annullato",
    );
  };

  const handleMoveToFolder = async (id: string, folderId: string | null) => {
    const { error } = await updateOwnState(id, { folder_id: folderId });
    if (error) {
      toast.error("Spostamento non riuscito", { description: error.message });
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, folder_id: folderId } : m)));
  };

  const handleCreateFolder = async (nameArg?: string) => {
    const name = (nameArg ?? newFolder).trim();
    if (name.length < 2) {
      toast.error("Il nome della cartella è troppo corto");
      return;
    }
    const { error } = await folders.create(name);
    if (error) {
      toast.error("Cartella non creata", { description: error });
      return;
    }
    setNewFolder("");
    setFolderDialogOpen(false);
    toast.success("Cartella creata");
  };

  const accountGroups = useMemo(() => {
    // Ordine di utilizzo/attività recente già fornito dal server (senderAddresses).
    const order = new Map<string, number>();
    senderAddresses.forEach((a, i) => order.set(a.toLowerCase(), i));
    const map = new Map<string, string[]>();
    for (const a of senderAddresses) {
      const domain = a.split("@")[1] ?? "";
      if (!map.has(domain)) map.set(domain, []);
      map.get(domain)!.push(a);
    }
    return [...map.entries()]
      .map(([domain, addresses]) => ({
        domain,
        addresses: addresses.sort(
          (x, y) => (order.get(x.toLowerCase()) ?? 999) - (order.get(y.toLowerCase()) ?? 999),
        ),
      }))
      .sort((x, y) => {
        const ix = Math.min(...x.addresses.map((a) => order.get(a.toLowerCase()) ?? 999));
        const iy = Math.min(...y.addresses.map((a) => order.get(a.toLowerCase()) ?? 999));
        return ix - iy;
      });
  }, [senderAddresses]);

  const visible = useMemo(() => {
    const live = messages.filter((m) => !m.deleted_at);
    let list: MessageRow[];
    if (activeFolder) {
      list = live.filter((m) => m.folder_id === activeFolder);
    } else {
      switch (openTab) {
        case "trash":
          list = messages.filter((m) => m.deleted_at);
          break;
        case "archive":
          list = live.filter((m) => !!m.archived_at);
          break;
        case "starred":
          list = live.filter((m) => m.is_starred && !m.archived_at);
          break;
        case "scheduled":
          list = live.filter((m) => m.status === "scheduled" && !m.archived_at);
          break;
        case "snoozed":
          list = live.filter(
            (m) =>
              m.recipient_id === userId &&
              !m.archived_at &&
              !!m.snoozed_until &&
              new Date(m.snoozed_until).getTime() > Date.now(),
          );
          break;
        case "spam":
          list = live.filter((m) => m.recipient_id === userId && m.is_spam && !m.archived_at);
          break;
        case "sent":
          list = live.filter(
            (m) => m.sender_id === userId && m.status !== "scheduled" && !m.archived_at,
          );
          break;
        case "drafts":
          list = [];
          break;
        default:
          list = live.filter(
            (m) =>
              m.recipient_id === userId &&
              !m.is_spam &&
              !m.archived_at &&
              m.status !== "scheduled" &&
              (!m.snoozed_until || new Date(m.snoozed_until).getTime() <= Date.now()),
          );
      }
    }
    if (onlyUnread) list = list.filter((m) => !m.read_at && m.recipient_id === userId);
    if (onlyAttachments) list = list.filter((m) => (attachments[m.id]?.length ?? 0) > 0);
    if (activeAccount) {
      const canon = canonicalMailAddress;
      const target = canon(activeAccount);
      list = list.filter((m) =>
        [m.recipient_email, m.sender_email, m.external_address].some(
          (v) => canon(v) === target,
        ),
      );
    }
    const q = submittedQuery.trim().toLowerCase();
    if (q.length > 0) {
      list = list.filter((m) => {
        const plain = m.is_encrypted
          ? decrypted[m.id]
          : readableMailContent(m.plain_subject, m.plain_body);
        const haystack = [
          m.sender_email,
          m.recipient_email,
          new Date(m.created_at).toLocaleString("it-IT"),
          plain?.subject ?? "",
          plain?.body ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      });
    }
    // Email ricevute non lette sempre in cima (ordine originale mantenuto nei due gruppi)
    const isUnread = (m: MessageRow) => !m.read_at && m.recipient_id === userId;
    const unread = list.filter(isUnread);
    if (unread.length === 0) return list;
    return [...unread, ...list.filter((m) => !isUnread(m))];
  }, [
    messages,
    openTab,
    userId,
    activeFolder,
    submittedQuery,
    decrypted,
    onlyUnread,
    onlyAttachments,
    attachments,
    activeAccount,
  ]);


  const unread = useMemo(() => {
    const canon = canonicalMailAddress;
    const target = activeAccount ? canon(activeAccount) : null;
    const inAccount = (m: MessageRow) =>
      !target ||
      [m.recipient_email, m.sender_email, m.external_address].some((v) => canon(v) === target);
    const messagesForAccount = messages.filter(inAccount);
    return {
      inbox: messagesForAccount.filter(
        (m) =>
          m.recipient_id === userId &&
          !m.read_at &&
          !m.deleted_at &&
          !m.archived_at &&
          !m.is_spam &&
          m.status !== "scheduled",
      ).length,
      spam: messagesForAccount.filter(
        (m) => m.recipient_id === userId && m.is_spam && !m.deleted_at && !m.read_at,
      ).length,
      sent: messagesForAccount.filter(
        (m) => m.sender_id === userId && !m.read_at && !m.deleted_at && m.status !== "scheduled",
      ).length,
      starred: messagesForAccount.filter((m) => m.is_starred && !m.deleted_at && !m.read_at).length,
      drafts: draftStore.drafts.length,
      scheduled: messagesForAccount.filter((m) => m.status === "scheduled" && !m.deleted_at).length,
      snoozed: messagesForAccount.filter(
        (m) =>
          m.recipient_id === userId &&
          !m.deleted_at &&
          !!m.snoozed_until &&
          new Date(m.snoozed_until).getTime() > Date.now(),
      ).length,
      trash: 0,
      archive: 0,
    };
  }, [messages, userId, draftStore.drafts, activeAccount]);



  const readingPane = settings.reading_pane;
  const selected = visible.find((m) => m.id === selectedId) ?? null;
  const paneMessages = readingPane === "expanded" ? visible : selected ? [selected] : [];
  const selectMessage = (m: MessageRow) => {
    setSelectedId(m.id);
    if (m.recipient_id === userId && !m.read_at && !m.deleted_at) void handleSetRead(m, true);
  };

  if (loadingProfile) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </main>
    );
  }

  if (recoveryCode) {
    return (
      <RecoveryKitDialog
        code={recoveryCode}
        email={profile?.email ?? ""}
        onDone={() => {
          if (userId) window.localStorage.removeItem(`mc-recovery-pending-${userId}`);
          setRecoveryCode(null);
        }}
      />
    );
  }

  if (unlocked === false && recoverMode) {
    return (
      <main className="grid-lines flex min-h-screen items-center justify-center px-6 py-12">
        <div className="panel w-full max-w-md space-y-4 p-8">
          <Logo className="mb-2" size={44} withWordmark />
          <h1 className="text-lg font-semibold">Reimposta la Master Password</h1>
          <p className="text-sm text-muted-foreground">
            Inserisci il codice del Kit di ripristino e scegli una nuova Master Password. Le email
            restano leggibili.
          </p>
          <div className="space-y-2">
            <Label htmlFor="rec-code">Codice di ripristino</Label>
            <Input
              id="rec-code"
              autoComplete="off"
              className="font-mono"
              placeholder="XXXX-XXXX-XXXX-..."
              value={recoverInput}
              onChange={(e) => setRecoverInput(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rec-new">Nuova Master Password</Label>
            <RevealPasswordInput id="rec-new" autoComplete="new-password" value={master} onChange={(e) => setMaster(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rec-new2">Conferma nuova Master Password</Label>
            <RevealPasswordInput id="rec-new2" autoComplete="new-password" value={masterConfirm} onChange={(e) => setMasterConfirm(e.target.value)} />
          </div>
          <Button className="w-full" disabled={working || !recoverInput || !master} onClick={() => void handleRecover()}>
            {working ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            Reimposta e sblocca
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => setRecoverMode(false)}>
            Annulla
          </Button>
        </div>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen flex-col">
      <main className="grid-lines flex flex-1 items-center justify-center px-6 py-12">
        <div className="panel w-full max-w-md p-8">
          <Logo className="mb-6" size={44} withWordmark tagline />
          <div className="mb-6 flex items-center gap-1.5">
            <span className="rounded-lg border border-border bg-surface-raised p-2 text-primary">
              {hasVault ? <LockKeyhole className="size-5" /> : <KeyRound className="size-5" />}
            </span>
            <div>
              <h1 className="text-lg font-semibold">
                {hasVault ? "Sblocca la cassetta postale" : "Genera le tue chiavi"}
              </h1>
              <p className="font-mono text-xs text-muted-foreground">{profile?.email}</p>
            </div>
          </div>

          <p className="mb-6 text-sm text-muted-foreground">
            {hasVault
              ? "La Master Password decifra localmente la tua chiave privata. Non viene mai inviata al server."
              : "Creiamo una coppia di chiavi RSA nel tuo browser. La chiave privata verrà cifrata con la Master Password: se la perdi, i messaggi sono irrecuperabili."}
          </p>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="master">Master Password</Label>
              <RevealPasswordInput
                id="master"
                autoComplete="current-password"
                name="master-password"
                value={master}
                onChange={(e) => setMaster(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && hasVault) void handleUnlock();
                }}
              />
              <p className="text-xs font-semibold text-gold">
                Da 5 a 20 caratteri, quello che vuoi tu, MA NON DIMENTICARLA
              </p>
              <p className="text-xs text-muted-foreground">
                Per sicurezza l'account si blocca automaticamente: reinserisci la "MASTERPASSWORD"
              </p>
            </div>
            {!hasVault && (
              <div className="space-y-2">
                <Label htmlFor="master2">Conferma Master Password</Label>
                <RevealPasswordInput
                  id="master2"
                  autoComplete="off"
                  value={masterConfirm}
                  onChange={(e) => setMasterConfirm(e.target.value)}
                />
              </div>
            )}
            <Button
              className="w-full"
              disabled={working || !master}
              onClick={() => (hasVault ? void handleUnlock() : void handleCreateVault())}
            >
              {working ? (
                <Loader2 className="size-4 animate-spin" />
              ) : hasVault ? (
                <Unlock className="size-4" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {hasVault ? "Sblocca" : "Genera e cifra le chiavi"}
            </Button>
            {hasVault && profile?.recovery_encrypted_private_key && (
              <button
                type="button"
                className="w-full text-xs text-gold underline-offset-4 hover:underline"
                onClick={() => {
                  setMaster("");
                  setMasterConfirm("");
                  setRecoverMode(true);
                }}
              >
                Ho dimenticato la Master Password (usa il Kit di ripristino)
              </button>
            )}
            <Button variant="ghost" className="w-full" onClick={() => void handleSignOut()}>
              <LogOut className="size-4" /> Esci
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TrialGateBanner />
      <header className="border-b border-border bg-surface/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-1.5">
            <Logo size={38} />
            <div>
            <p className="flex flex-wrap items-center gap-2 font-mono text-sm font-semibold tracking-[0.18em]">
              MAILCRIPTY
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-primary">
                End-to-end (E2EE)
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              {profile?.email} · impronta chiave{" "}
              <span className="font-mono">
                {keyFingerprint ?? "—"}
              </span>
            </p>
            </div>
          </div>
        </div>
      </header>

      <div
        className={`mx-auto grid w-full max-w-[100rem] flex-1 gap-6 px-6 py-8 ${
          composeOpen && !composeFull ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : "lg:grid-cols-1"
        }`}
      >
        {composeOpen ? (
        <section className="panel order-1 min-w-0 h-fit p-6 lg:order-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Send className="size-4 text-primary" />{" "}
              {replyTo ? "Risposta" : draftId ? "Bozza in corso" : "Nuovo messaggio"}
            </h2>
            <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-destructive"
              onClick={resetComposer}
              aria-label="Elimina bozza"
              title="Elimina bozza"
            >
              <Trash2 className="size-3" />
              <span className="hidden xl:inline">Elimina bozza</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="hidden h-7 gap-1 px-2 text-xs lg:inline-flex"
              onClick={() => setComposeFull((v) => !v)}
              title={composeFull ? "Riduci a 2/3" : "Pagina intera"}
            >
              {composeFull ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
              {composeFull ? "Riduci" : "Pagina intera"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              onClick={() => setComposeOpen(false)}
            >
              <X className="size-3" /> Chiudi
            </Button>
            </div>
          </div>


          <div className="mt-5 space-y-4">
            {senderAddresses.length > 1 && (
              <div className="space-y-2">
                <Label htmlFor="from">Mittente</Label>
                <select
                  id="from"
                  className="w-full rounded-md border-2 border-ring bg-background px-3 py-2 text-sm"
                  value={fromAddress || senderAddresses[0]}
                  onChange={(e) => setFromAddress(e.target.value)}
                >
                  {senderAddresses.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="to">Destinatari</Label>
              <RecipientInput id="to" value={to} onChange={setTo} draft={toDraft} onDraftChange={setToDraft} contacts={contacts} placeholder="destinatario@dominio.it" />
            </div>
            <div className="flex items-center gap-1.5">
              <Label htmlFor="subject" className="shrink-0">Oggetto</Label>
              <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="flex-1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">Messaggio</Label>
              <ComposerMessageField
                id="body"
                ref={bodyRef}
                rows={replyTo ? 30 : 7}
                files={files}
                value={body}
                onChange={(e) => setBody(e.target.value)}

                onPaste={(e) => {
                  const items = Array.from(e.clipboardData?.items ?? []);
                  const pastedFiles = items
                    .filter((i) => i.kind === "file")
                    .map((i) => i.getAsFile())
                    .filter((f): f is File => !!f);
                  if (pastedFiles.length > 0) {
                    e.preventDefault();
                    addFiles(
                      pastedFiles.map((f) =>
                        f.name && f.name !== "image.png"
                          ? f
                          : new File([f], `incolla-${Date.now()}.${(f.type.split("/")[1] || "png")}`, {
                              type: f.type,
                            }),
                      ),
                    );
                    toast.success(
                      pastedFiles.length === 1
                        ? "Allegato incollato dagli appunti"
                        : `${pastedFiles.length} allegati incollati dagli appunti`,
                    );
                    return;
                  }
                  const html = e.clipboardData?.getData("text/html");
                  const plain = e.clipboardData?.getData("text/plain");
                  if (html && !plain) {
                    e.preventDefault();
                    const target = e.currentTarget;
                    const text = readableMailContent(null, html).body;
                    const start = target.selectionStart ?? body.length;
                    const end = target.selectionEnd ?? body.length;
                    setBody(body.slice(0, start) + text + body.slice(end));
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const dropped = Array.from(e.dataTransfer?.files ?? []);
                  if (dropped.length > 0) {
                    e.preventDefault();
                    addFiles(dropped);
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                Puoi incollare con Ctrl+V testo, immagini e file dagli appunti: i file diventano
                allegati cifrati.
              </p>

            </div>
            <div className="space-y-2">
              <Label htmlFor="schedule" className="flex items-center gap-2">
                <Clock className="size-4 text-primary" /> Invio differito (opzionale)
              </Label>
              <div className="flex items-end gap-2">
                <Input
                  id="schedule"
                  type="date"
                  min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 10)}
                  value={scheduledAt.slice(0, 10)}
                  onChange={(e) => {
                    const time =
                      scheduledAt.slice(11, 16) ||
                      `${String(new Date().getHours()).padStart(2, "0")}:00`;
                    setScheduledAt(e.target.value ? `${e.target.value}T${time}` : "");
                  }}
                  className="min-w-0 flex-1"
                />
                <select
                  aria-label="Ora"
                  value={Number(scheduledAt.slice(11, 13) || new Date().getHours())}
                  onChange={(e) =>
                    setScheduledAt(
                      `${scheduledAt.slice(0, 10) || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}T${String(e.target.value).padStart(2, "0")}:${scheduledAt.slice(14, 16) || "00"}`,
                    )
                  }
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, "0")}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Minuti"
                  value={Number(scheduledAt.slice(14, 16) || 0)}
                  onChange={(e) =>
                    setScheduledAt(
                      `${scheduledAt.slice(0, 10) || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}T${String(scheduledAt.slice(11, 13) || new Date().getHours()).padStart(2, "0")}:${String(e.target.value).padStart(2, "0")}`,
                    )
                  }
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                >
                  {[0, 10, 20, 30, 40, 50].map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="files" className="flex items-center gap-2">
                <Paperclip className="size-4 text-primary" /> Allegati cifrati (max {Math.round(PLAN_LIMITS[planInfo.tier].encryptedAttachmentBytes / 1024 / 1024)} MB)
              </Label>
              <div
                className={cn(
                  "relative rounded-md border-2 border-dashed border-ring bg-surface-raised-lighter transition-colors",
                  draggingFiles ? "border-primary bg-primary/10" : "hover:border-primary/60",
                )}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!draggingFiles) setDraggingFiles(true);
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                  setDraggingFiles(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingFiles(false);
                  addFiles(Array.from(e.dataTransfer?.files ?? []));
                }}
              >
                <Input
                  id="files"
                  type="file"
                  multiple
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []);
                    if (picked.length) addFiles(picked);
                    e.target.value = "";
                  }}
                  className="h-[72px] w-full cursor-pointer appearance-none border-0 bg-transparent text-transparent shadow-none file:hidden"
                />
                <span className="pointer-events-none absolute inset-y-0 left-3 right-3 flex flex-col justify-center gap-1">
                  <span className="truncate text-sm text-foreground">
                    {files.length > 0
                      ? `${files.length} file allegat${files.length === 1 ? "o" : "i"} su ${MAX_ATTACHMENT_COUNT}. Aggiungi o trascina file:`
                      : "Scegli file: nessun file selezionato"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Trascina qui i file da allegare: fino a {MAX_ATTACHMENT_COUNT} in tutto, max {Math.round(PLAN_LIMITS[planInfo.tier].encryptedAttachmentBytes / 1024 / 1024)} MB.
                  </span>
                </span>
              </div>
              {files.length > 0 && (
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {files.map((f, i) => (
                    <li
                      key={`${f.name}:${f.size}:${i}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2"
                    >
                      <span className="truncate">{f.name}</span>
                      <span className="shrink-0">{formatBytes(f.size)}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Rimuovi allegato ${f.name}`}
                        title="Rimuovi allegato"
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                  <li
                    className={
                      attachedBytes > PLAN_LIMITS[planInfo.tier].encryptedAttachmentBytes
                        ? "font-semibold text-destructive"
                        : "text-muted-foreground"
                    }
                  >
                    Totale {formatBytes(attachedBytes)} / {Math.round(PLAN_LIMITS[planInfo.tier].encryptedAttachmentBytes / 1024 / 1024)} MB
                  </li>
                </ul>
              )}
            </div>
            {settings.signature_enabled && settings.signature.trim() && (
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={useSignature}
                  onChange={(e) => setUseSignature(e.target.checked)}
                  className="size-4 accent-[hsl(var(--primary))]"
                />
                Aggiungi la mia firma in fondo al messaggio
              </label>
            )}
            {replyTo && (
              <button
                type="button"
                onClick={resetComposer}
                className="text-xs text-muted-foreground underline"
              >
                Annulla risposta e svuota il modulo
              </button>
            )}
            {secureIssued && (
              <div className="rounded-lg border border-primary/50 bg-surface-raised p-3 text-xs">
                <p className="font-semibold">
                  Codice di accesso per {secureIssued.to}
                </p>
                <p className="mt-1 font-mono text-lg tracking-[0.3em]">{secureIssued.code}</p>
                <p className="mt-2 text-muted-foreground">
                  Comunicalo a voce o su un altro canale: senza questo codice il messaggio non è
                  leggibile. Non potremo mostrartelo di nuovo. Il link è valido {secureIssued.days} giorni.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="underline"
                    onClick={() => void navigator.clipboard.writeText(secureIssued.code)}
                  >
                    Copia codice
                  </button>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => void navigator.clipboard.writeText(secureIssued.link)}
                  >
                    Copia link
                  </button>
                  <button type="button" className="underline" onClick={() => setSecureIssued(null)}>
                    Chiudi
                  </button>
                </div>
              </div>
            )}
            {isExternalRecipient && !scheduledAt && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/10 p-3">
                <Label htmlFor="secure-expiry" className="text-xs">Scadenza del link protetto</Label>
                <select
                  id="secure-expiry"
                  value={secureExpiryDays}
                  onChange={(e) => setSecureExpiryDays(Number(e.target.value) as SecureLinkExpiryDays)}
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                >
                  {SECURE_LINK_EXPIRY_DAYS.map((days) => <option key={days} value={days}>{days} giorni</option>)}
                </select>
              </div>
            )}
            {isExternalRecipient && (
              <div className="flex items-start gap-2 rounded-lg border-2 border-destructive bg-destructive/10 p-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <p className="text-xs font-bold text-destructive">
                  Se scegli "Invia senza cifratura", questa email non sarà criptata.
                  <br />
                  Per proteggere il contenuto verso questo indirizzo, scegli "Cifra e invia":
                  il destinatario riceverà un link protetto da codice, valido {secureExpiryDays} giorni.
                </p>
              </div>
            )}
            {/* Campo trappola: invisibile alle persone, i bot lo compilano. */}
            <input type="text" {...spamGuard.honeypotProps} />
            <div className="grid grid-cols-2 gap-2">
              <Button className="min-w-0 px-2 text-xs" disabled={sending} onClick={() => void handleSend("encrypted")}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                <span className="truncate">{scheduledAt ? "Programma cifrato" : "Cifra e invia"}</span>
              </Button>
              <Button variant="danger" className="min-w-0 px-2 text-xs" disabled={sending} onClick={() => void handleSend("plain")}>
                {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                <span className="truncate">Invia senza cifratura</span>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              "Cifra e invia" protegge oggetto, testo e allegati: verso indirizzi esterni invia un link
              protetto da codice (senza invio differito). "Invia senza cifratura"
              lascia oggetto e testo leggibili. Con l'invio differito il messaggio resta in
              "Programmati" fino all'orario scelto.
            </p>
          </div>
        </section>
        ) : null}

        <section className={`panel order-2 min-w-0 p-4 lg:order-1 ${composeOpen && composeFull ? "lg:hidden" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Inbox className="size-4 text-primary" /> Messaggi
            </h2>
            <Button
              size="sm"
              className="h-7 gap-1 px-3 text-xs"
              onClick={() => {
                setComposeOpen(true);
                requestAnimationFrame(() => {
                  const el = document.getElementById("to") as HTMLInputElement | null;
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  el?.focus();
                });
              }}
            >
              <Send className="size-3" /> Nuova mail
            </Button>
            <div className="ml-auto flex flex-nowrap items-center gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link to="/rubrica">
                  <Users className="size-4" /> Rubrica
                </Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/calendario">
                  <CalendarDays className="size-4" /> Calendario
                </Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/chat">
                  <MessageCircle className="size-4" /> Chat
                </Link>
              </Button>
              <AccountMenu onSignOut={() => void handleSignOut()} onLock={handleLock} />
              <Button asChild variant="secondary" size="sm">
                <Link to="/dashboard">
                  <Settings className="size-4" /> Impostazioni
                </Link>
              </Button>
            </div>
            <div className="basis-full" aria-hidden />
            <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1">
              {([
                "inbox",
                "sent",
                "drafts",
                "starred",
                "scheduled",
                "snoozed",
                "spam",
                "trash",
                "archive",
              ] as const).map((tab) => {
                const active = openTab === tab && !activeFolder;
                const labels = {
                  inbox: "In arrivo",
                  sent: "Inviati",
                  drafts: "Bozze",
                  starred: "Speciali",
                  scheduled: "Programmati",
                  snoozed: "Posticipati",
                  spam: "Spam",
                  trash: "Cestino",
                  archive: "Archivio",
                } as const;

                return (
                  <button
                    key={tab}
                    onClick={() => {
                      setActiveFolder(null);
                      setOpenTab(tab);
                    }}
                    className={`flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium tracking-tight transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {labels[tab]}
                    {unread[tab] > 0 && (
                      <span
                        aria-label={`${unread[tab]} elementi`}
                        className={`min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          active
                            ? "bg-primary-foreground text-primary"
                            : "bg-primary text-primary-foreground"
                        }`}
                      >
                        {unread[tab] > 99 ? "99+" : unread[tab]}
                      </span>
                    )}
                  </button>
                );
              })}
              <span className="group relative inline-flex">
                <button
                  aria-label="Nuova cartella"
                  title="Nuova cartella"
                  onClick={() => {
                    setNewFolder("");
                    setFolderDialogOpen(true);
                  }}
                  className="flex items-center rounded-md px-3 py-1 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <FolderPlus className="size-4" />
                </button>
                <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[11px] text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                  Nuova cartella
                </span>
              </span>
            </div>
          </div>

          <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Nuova cartella</DialogTitle>
              </DialogHeader>
              <Input
                autoFocus
                placeholder="Nome della cartella"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleCreateFolder();
                }}
              />
              <DialogFooter>
                <Button variant="ghost" onClick={() => setFolderDialogOpen(false)}>
                  Annulla
                </Button>
                <Button onClick={() => void handleCreateFolder()}>Crea</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>


          <div className="mt-2 flex flex-wrap items-center gap-2">
            {folders.folders.map((f) => (
              <span
                key={f.id}
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${
                  activeFolder === f.id
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                <button onClick={() => setActiveFolder(activeFolder === f.id ? null : f.id)}>
                  {f.name}
                </button>
                <button
                  aria-label={`Elimina cartella ${f.name}`}
                  onClick={() => void folders.remove(f.id)}
                  className="hover:text-destructive"
                >
                  <Trash2 className="size-3" />
                </button>
              </span>
            ))}
          </div>



          <div className="mt-2 flex flex-wrap items-center gap-2">
            {senderAddresses.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" aria-label="Scegli account" className="h-9 w-[280px] max-w-[280px] shrink-0 justify-start">
                    <Mail className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate">{activeAccount || "Seleziona Email"}</span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-[28rem] min-w-[20rem]">
                  <DropdownMenuItem
                    className={!activeAccount ? "bg-accent text-accent-foreground" : undefined}
                    onSelect={() => setActiveAccount("")}
                  >
                    Tutte Email
                  </DropdownMenuItem>
                  {accountGroups.map((group) => (
                    <div key={group.domain}>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-muted-foreground">@{group.domain}</DropdownMenuLabel>
                      {group.addresses.map((address) => (
                        <DropdownMenuItem
                          key={address}
                          className={activeAccount === address ? "bg-accent text-accent-foreground" : undefined}
                          onSelect={() => {
                            setActiveAccount(address);
                            setFromAddress(address);
                          }}
                        >
                          {address}
                        </DropdownMenuItem>
                      ))}
                    </div>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <div className="relative mx-auto min-w-[220px] max-w-xl flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 pl-9 pr-9 text-sm"
                placeholder="Cerca in mittente, oggetto e testo (anche cifrato)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setSubmittedQuery(query);
                  }
                }}
              />
              {query.length > 0 ? (
                <>
                  <button
                    type="button"
                    title="Cancella ricerca"
                    aria-label="Cancella ricerca"
                    className="absolute right-9 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    onClick={() => {
                      setQuery("");
                      setSubmittedQuery("");
                    }}
                  >
                    <X className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Cerca (Invio)"
                    aria-label="Cerca (Invio)"
                    className="absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    onClick={() => setSubmittedQuery(query)}
                  >
                    <CornerDownLeft className="size-3.5" />
                  </button>
                </>
              ) : null}
              <SearchIndexIndicator
                active={indexReady}
                done={indexProgress.done}
                total={indexProgress.total}
                className={query.length > 0 ? "right-16" : undefined}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={onlyUnread}
                onChange={(e) => setOnlyUnread(e.target.checked)}
                className="size-4 accent-[hsl(var(--primary))]"
              />
              Solo non letti
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={onlyAttachments}
                onChange={(e) => setOnlyAttachments(e.target.checked)}
                className="size-4 accent-[hsl(var(--primary))]"
              />
              Con allegati
            </label>
          </div>

          {openTab === "drafts" && !activeFolder ? (
            <div className="mt-5 space-y-3">
              {draftStore.drafts.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  Nessuna bozza salvata. Le email non inviate vengono salvate cifrate automaticamente.
                </p>
              )}
              {draftStore.drafts.map((d) => (
                <article
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">Bozza cifrata</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      aggiornata il {new Date(d.updated_at).toLocaleString("it-IT")}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="secondary" onClick={() => void openDraft(d.id)}>
                      Riprendi
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Elimina bozza"
                      onClick={() => void draftStore.remove(d.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
          <div className="@container mt-5">
          <div
            className={
              readingPane === "right"
                ? "grid gap-4 @[640px]:grid-cols-[280px_minmax(0,1fr)]"
                : "flex flex-col gap-4"
            }
          >
            {readingPane !== "expanded" && (
              <div
                className={`min-w-0 space-y-1 overflow-y-auto rounded-xl border border-border bg-surface p-2 ${
                  readingPane === "bottom" ? "max-h-72" : "@[640px]:max-h-[70vh]"
                } ${selected ? "hidden @[640px]:block" : ""}`}
              >
                {visible.length === 0 && (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    Nessun messaggio. Prova a scriverti da solo per testare la cifratura.
                  </p>
                )}
                {visible.map((m, idx) => {
                  const head = m.is_encrypted
                    ? decrypted[m.id]
                    : readableMailContent(m.plain_subject, m.plain_body);
                  const unread = m.recipient_id === userId && !m.read_at;
                  const unreadCount = visible.filter(
                    (x) => x.recipient_id === userId && !x.read_at,
                  ).length;
                  const showUnreadHeader = unread && idx === 0;
                  const showReadHeader = !unread && unreadCount > 0 && idx === unreadCount;
                  return (
                    <div key={m.id}>
                    {showUnreadHeader && (
                      <div className="flex items-center gap-2 px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                        <span className="size-2 rounded-full bg-primary" />
                        Non lette ({unreadCount})
                      </div>
                    )}
                    {showReadHeader && (
                      <div className="mt-2 flex items-center gap-2 px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="h-px flex-1 bg-border" />
                        Già lette
                        <span className="h-px flex-1 bg-border" />
                      </div>
                    )}
                    <button
                      onClick={() => selectMessage(m)}
                      className={`flex w-full min-w-0 flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors ${
                        selected?.id === m.id ? "bg-primary/10" : "hover:bg-surface-2"
                      }`}
                    >
                      <span className="flex w-full min-w-0 items-center gap-2">
                        {unread && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                        <span
                          className={`min-w-0 truncate font-mono text-xs ${
                            unread ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {m.recipient_id === userId ? m.sender_email : m.recipient_email}
                        </span>
                        {(attachments[m.id]?.length ?? 0) > 0 && (
                          <Paperclip className="size-3 shrink-0 text-primary" />
                        )}
                      </span>
                      <span
                        className={`w-full min-w-0 truncate text-sm ${unread ? "font-semibold" : "font-normal"}`}
                      >
                        {head?.subject || (m.is_encrypted ? "Messaggio cifrato" : "(nessun oggetto)")}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {new Date(m.created_at).toLocaleString("it-IT")}
                      </span>
                    </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div
              className={`min-w-0 space-y-3 ${
                readingPane !== "expanded" && !selected ? "hidden lg:block" : ""
              }`}
            >
              {readingPane !== "expanded" && selected && (
                <button
                  onClick={() => setSelectedId(null)}
                  className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground lg:hidden"
                >
                  ← Indietro
                </button>
              )}
              {paneMessages.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  {readingPane === "expanded"
                    ? "Nessun messaggio. Prova a scriverti da solo per testare la cifratura."
                    : "Seleziona un messaggio dall'elenco per leggerlo."}
                </p>
              )}
            {paneMessages.map((m) => {
              const open = m.is_encrypted

                ? decrypted[m.id]
                : readableMailContent(m.plain_subject, m.plain_body);
              const neighbours = mailNeighbours(visible, m.id);
              const navigateMessage = (target: MessageRow | null) => {
                if (!target) return;
                selectMessage(target);
                if (readingPane === "expanded") {
                  document.getElementById(`mail-message-${target.id}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
                }
              };
              const actionsRow = (
                <MailReadingActions
                  received={m.recipient_id === userId}
                  deleted={!!m.deleted_at}
                  read={!!m.read_at}
                  archived={!!m.archived_at}
                  spam={!!m.is_spam}
                  snoozedUntil={m.snoozed_until}
                  canRead={!!open}
                  hasPrevious={!!neighbours.previous}
                  hasNext={!!neighbours.next}
                  onRead={(read) => void handleSetRead(m, read)}
                  onCalendar={() => {
                    if (!open) {
                      toast.error("Decifra prima il messaggio per aggiungerlo al calendario");
                      return;
                    }
                    setCalendarMessage(m);
                  }}
                  onSnooze={(iso) => void handleSnooze(m, iso)}
                  onDelete={() => void handleDelete(m.id)}
                  onArchive={() => void handleArchive(m, !m.archived_at)}
                  onNotSpam={() => void handleReportSpam(m, false)}
                  onPrevious={() => navigateMessage(neighbours.previous)}
                  onNext={() => navigateMessage(neighbours.next)}
                />
              );
              return (
                <article key={m.id} id={`mail-message-${m.id}`} className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-4">
                  <MailTranslateProvider text={open?.body ?? ""}>
                  <div className="min-w-0 space-y-2">
                    <div className="grid min-w-0 gap-1 font-mono text-xs leading-5 text-muted-foreground">
                      <div className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-1.5">
                        <span className="pt-1 font-sans text-[11px] font-bold uppercase text-label-from">
                          DA
                        </span>
                        <span className="min-w-0 break-all py-1">{m.sender_email}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            void navigator.clipboard.writeText(m.sender_email);
                            toast("Indirizzo mittente copiato");
                          }}
                          aria-label="Copia indirizzo mittente"
                          title="Copia indirizzo mittente"
                          className="size-7 shrink-0 border-transparent bg-transparent text-muted-foreground hover:text-primary [&_svg]:size-3.5"
                        >
                          <Copy />
                        </Button>
                      </div>
                      <div className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-1.5">
                        <span className="pt-1 font-sans text-[11px] font-bold uppercase text-label-to">
                          A
                        </span>
                        <span className="min-w-0 break-all py-1">{m.recipient_email}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            void navigator.clipboard.writeText(m.recipient_email);
                            toast("Indirizzo destinatario copiato");
                          }}
                          aria-label="Copia indirizzo destinatario"
                          title="Copia indirizzo destinatario"
                          className="size-7 shrink-0 border-transparent bg-transparent text-muted-foreground hover:text-primary [&_svg]:size-3.5"
                        >
                          <Copy />
                        </Button>
                      </div>
                    </div>


                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {m.status === "scheduled" && m.scheduled_at && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-primary px-2 py-1 text-[11px] font-bold text-primary [overflow-wrap:anywhere]">
                          <Clock className="size-3 shrink-0" />
                          {new Date(m.scheduled_at).toLocaleString("it-IT")}
                        </span>
                      )}
                      {scheduledHoldLabel(sendHolds[m.id]) && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-destructive px-2 py-1 text-[11px] font-bold text-destructive [overflow-wrap:anywhere]">
                          <AlertTriangle className="size-3 shrink-0" /> {scheduledHoldLabel(sendHolds[m.id])}
                        </span>
                      )}
                      {!m.is_encrypted && (
                        <span className="flex items-center gap-1 rounded-md border border-destructive px-2 py-1 text-[11px] font-bold uppercase text-destructive">
                          <AlertTriangle className="size-3 shrink-0" /> Non cifrata
                        </span>
                      )}
                      {m.copied_from_message_id && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-bold text-muted-foreground [overflow-wrap:anywhere]">
                          Copia dell'alias condiviso: inviata da un altro partecipante
                        </span>
                      )}
                      {m.is_spam && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-destructive bg-destructive/10 px-2 py-1 text-[11px] font-bold uppercase text-destructive [overflow-wrap:anywhere]">
                          <AlertTriangle className="size-3 shrink-0" /> Spam
                          {m.spam_reason ? ` · ${m.spam_reason}` : ""}
                        </span>
                      )}
                      {!m.is_spam && (m.spam_score ?? 0) >= 45 && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-gold px-2 py-1 text-[11px] font-bold uppercase text-gold [overflow-wrap:anywhere]">
                          <AlertTriangle className="size-3 shrink-0" /> Sospetta
                          {m.spam_reason ? ` · ${m.spam_reason}` : ""}
                        </span>
                      )}
                      <time className="min-w-0 font-mono text-xs leading-5 text-muted-foreground">
                        {new Date(m.created_at).toLocaleString("it-IT")}
                      </time>
                      {!m.is_encrypted && (
                        <p className="min-w-0 text-xs font-bold text-destructive">
                          Questa email NON è criptata: è stata inviata o ricevuta in chiaro.
                        </p>
                      )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => void handleToggleStar(m)}
                        aria-label={m.is_starred ? "Togli da speciali" : "Segna come speciale"}
                        title={m.is_starred ? "Togli da speciali" : "Segna come speciale"}
                        className={`size-8 border-transparent bg-transparent ${m.is_starred ? "text-gold" : "text-muted-foreground"}`}
                      >
                        <Star className={m.is_starred ? "fill-current" : ""} />
                      </Button>
                      {m.recipient_id === userId && !m.deleted_at && (
                        <MessageActionsMenu
                          isRead={!!m.read_at}
                          snoozedUntil={m.snoozed_until}
                          isSpam={m.is_spam}
                          onSetRead={(read) => void handleSetRead(m, read)}
                          onSnooze={(iso) => void handleSnooze(m, iso)}
                          onReportSpam={() => void handleReportSpam(m, true)}
                          onReportNotSpam={() => void handleReportSpam(m, false)}
                        />
                      )}
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {m.snoozed_until && new Date(m.snoozed_until).getTime() > Date.now() && (
                        <span className="flex max-w-full items-center gap-1 rounded-md border border-gold px-2 py-1 text-[11px] font-bold text-gold [overflow-wrap:anywhere]">
                          <Clock className="size-3 shrink-0" />
                          {new Date(m.snoozed_until).toLocaleString("it-IT")}
                        </span>
                      )}
                      {folders.folders.length > 0 && (
                        <select
                          aria-label="Sposta in cartella"
                          value={m.folder_id ?? ""}
                          onChange={(e) => void handleMoveToFolder(m.id, e.target.value || null)}
                          className="h-8 min-w-0 max-w-full rounded-md border border-border bg-surface px-2 text-xs text-muted-foreground"
                        >
                          <option value="">Nessuna cartella</option>
                          {folders.folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {m.deleted_at && (
                        <>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => void handleRestore(m.id)}
                            aria-label="Ripristina messaggio"
                            title="Ripristina messaggio"
                            className="size-8 text-muted-foreground hover:text-primary"
                          >
                            <Undo2 />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => void handlePurge(m.id)}
                            aria-label="Elimina definitivamente"
                            title="Elimina definitivamente"
                            className="size-8 text-destructive"
                          >
                            <Trash2 />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {open ? (
                    <div className="mt-2 select-text rounded-lg border border-border bg-surface-raised p-3 [cursor:text]">
                      <div className="flex items-center gap-1.5">
                        <p className="shrink-0 text-sm font-semibold text-foreground">Oggetto</p>
                        <h3 className="min-w-0 flex-1 rounded-lg border-2 border-primary bg-background px-3 py-1.5 text-sm font-medium text-foreground [overflow-wrap:anywhere]">
                          {open.subject}
                        </h3>
                      </div>
                      <div className="mt-2">{actionsRow}</div>
                      <MailTranslatedBody
                        className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground"
                        original={!m.is_encrypted ? (
                          <MailHtmlBody
                            key={m.id}
                            messageId={m.id}
                            userId={userId}
                            sender={m.sender_email}
                            text={open.body}
                            privateKey={privateKeyRef.current}
                            preferences={imagePreferences}
                            inlineAttachments={attachments[m.id]}
                            className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground"
                          />
                        ) : undefined}
                      />

                      {(attachments[m.id]?.length ?? 0) > 0 && (
                        <ul className="mt-3 space-y-1 border-t border-border pt-3">
                          {attachments[m.id]!.map((a) => (
                            <li key={a.id} className="flex items-center justify-between gap-2 text-xs">
                              <span className="flex min-w-0 items-center gap-3">
                                {a.mime_type.startsWith("image/") && userId && privateKeyRef.current ? (
                                  <AttachmentPreview
                                    row={a}
                                    userId={userId}
                                    privateKey={privateKeyRef.current}
                                  />
                                ) : null}
                                <Paperclip className="size-3 shrink-0 text-primary" />
                                <span className="truncate">{a.filename}</span>
                                <span className="text-muted-foreground">{formatBytes(a.plain_size_bytes ?? a.size_bytes)}</span>
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => void handleDownloadAttachment(a)}
                              >
                                <Download className="size-4" /> Scarica
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                        <Button size="sm" variant="secondary" onClick={() => openReply(m, false, false)}>
                          <Reply className="size-4" /> Rispondi
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openReply(m, true, false)}>
                          <ReplyAll className="size-4" /> Rispondi a tutti
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRulesFor(m)}>
                          <SlidersHorizontal className="size-4" /> {rulesTr("title")}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openReply(m, false, true)}>

                          <Forward className="size-4" /> Inoltra
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-lg border border-border bg-background/60 p-4">
                      <div className="mb-3">{actionsRow}</div>
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {(m.ciphertext ?? "").slice(0, 96)}…
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-3"
                        onClick={() => void handleDecrypt(m)}
                      >
                        <Unlock className="size-4" /> Decifra con la chiave privata
                      </Button>
                    </div>
                  )}
                  </MailTranslateProvider>
                </article>
              );
            })}
            </div>
          </div>
          </div>
          )}

        </section>
      </div>

      <EmailToCalendarDialog
        userId={userId}
        message={calendarMessage ? (() => {
          const content = calendarMessage.is_encrypted
            ? decrypted[calendarMessage.id]
            : readableMailContent(calendarMessage.plain_subject, calendarMessage.plain_body);
          return {
            id: calendarMessage.id,
            subject: content?.subject ?? "",
            body: content?.body ?? "",
          };
        })() : null}
        onClose={() => setCalendarMessage(null)}
      />

      <Dialog open={rulesFor !== null} onOpenChange={(o) => { if (!o) setRulesFor(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{rulesTr("title")}</DialogTitle>
          </DialogHeader>
          {rulesFor && (
            <MailRulesSection
              userId={userId}
              initial={
                rulesFor.recipient_id === userId
                  ? { from_contains: rulesFor.sender_email }
                  : { to_contains: rulesFor.recipient_email }
              }
              onClose={() => setRulesFor(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <SiteFooter />

    </div>
  );
}
