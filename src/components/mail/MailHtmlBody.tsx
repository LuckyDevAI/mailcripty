import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Code, Image, ImageOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { decryptMessage, messageEnvelope, type EncryptedMessage } from '@/lib/crypto';
import { mailHtmlDocument, normalizeContentId } from '@/lib/mail-html';
import { decryptAttachmentDataUrl, type AttachmentRow } from '@/lib/attachments';
import { normalizeImageSender, senderImagesAllowed } from '@/lib/mail-image-policy';
import { useMailViewText } from '@/lib/i18n-mail-view';
import { Button } from '@/components/ui/button';
import { MailBodyText } from '@/components/mail/MailBodyText';
import { useOptionalMailTranslate } from '@/components/mail/MailTranslate';

type ImagePreferences = {
  allowedSenders: string[];
  loading: boolean;
  saving: boolean;
  setAllowed: (sender: string, allow: boolean) => Promise<unknown>;
};
export type MailHtmlBodyProps = {
  messageId: string;
  userId: string | null;
  sender: string;
  text: string;
  privateKey: CryptoKey | null;
  preferences: ImagePreferences;
  originalHtml?: string | undefined;
  canLoadHtml?: boolean | undefined;
  className?: string | undefined;
  inlineAttachments?: AttachmentRow[] | undefined;
};

function readEnvelope(value: unknown): EncryptedMessage | null {
  if (!value || typeof value !== 'object') return null;
  if (!('iv' in value) || !('ciphertext' in value) || !('encryptedAesKey' in value)) return null;
  if (typeof value.iv !== 'string' || typeof value.ciphertext !== 'string' || typeof value.encryptedAesKey !== 'string') return null;
  const keyId = 'keyId' in value && typeof value.keyId === 'string' ? value.keyId : null;
  return messageEnvelope(value.iv, value.ciphertext, value.encryptedAesKey, keyId);
}

export function MailHtmlBody({ messageId, userId, sender, text, privateKey, preferences, originalHtml, canLoadHtml = true, className, inlineAttachments }: MailHtmlBodyProps) {
  const tr = useMailViewText();
  const [mode, setMode] = useState<'html' | 'text'>('html');
  const [showOnce, setShowOnce] = useState(false);
  const [locallyBlocked, setLocallyBlocked] = useState(false);
  const [rendered, setRendered] = useState<{ document: string; imageCount: number; body: string; css: string } | null>(null);
  const [inlineImages, setInlineImages] = useState<Record<string, string>>({});
  const [height, setHeight] = useState(256);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const htmlQuery = useQuery({
    queryKey: ['mail-original-html', userId, messageId],
    enabled: !!userId && !!privateKey && canLoadHtml && originalHtml === undefined,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      if (!privateKey) return null;
      const { data, error } = await supabase.from('messages').select('html_envelope').eq('id', messageId).maybeSingle();
      if (error) throw new Error('HTML unavailable');
      const envelope = readEnvelope(data?.html_envelope);
      if (!envelope) return null;
      return decryptMessage(envelope, privateKey);
    },
  });
  const html = originalHtml ?? htmlQuery.data ?? null;
  const translation = useOptionalMailTranslate();
  const setSourceHtml = translation?.setSourceHtml;
  // La traduzione sostituisce solo i testi: passa dalla stessa sanificazione dell'originale.
  const shownHtml = translation?.translatedHtml ?? html;
  const shownText = translation?.bodyText ?? text;
  useEffect(() => {
    if (!setSourceHtml) return;
    setSourceHtml(mode === 'html' && html ? html : null);
    return () => setSourceHtml(null);
  }, [setSourceHtml, html, mode]);
  const alwaysAllowed = senderImagesAllowed(sender, preferences.allowedSenders);
  const allowImages = !locallyBlocked && !preferences.loading && (alwaysAllowed || showOnce);
  // Immagini incorporate (cid:) decifrate in locale dagli allegati del messaggio.
  useEffect(() => {
    if (!html || !userId || !privateKey || !inlineAttachments?.length || !/src\s*=\s*["']?\s*cid:/i.test(html)) return;
    let cancelled = false;
    const raster = inlineAttachments.filter((a) => /^image\/(png|jpeg|gif|webp)$/i.test(a.mime_type) && a.size_bytes < 3 * 1024 * 1024);
    void Promise.allSettled(raster.map(async (a) => ({ a, url: await decryptAttachmentDataUrl(a, userId, privateKey) }))).then((results) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const r of results) {
        if (r.status !== 'fulfilled') continue;
        const { a, url } = r.value;
        if (a.content_id) map[normalizeContentId(a.content_id)] = url;
        // Email precedenti: abbina il cid al nome del file (es. image001.png@01D...).
        const name = a.filename.toLowerCase();
        for (const m of html.matchAll(/cid:([^"'\s>)]+)/gi)) {
          const cid = normalizeContentId(m[1] ?? '');
          if (!map[cid] && (cid === name || cid.split('@')[0] === name)) map[cid] = url;
        }
      }
      setInlineImages(map);
    });
    return () => { cancelled = true; };
  }, [html, userId, privateKey, inlineAttachments]);

  // Altezza adattata al contenuto: misurata in una copia isolata (shadow DOM) della stessa larghezza.
  useEffect(() => {
    const frame = frameRef.current;
    if (!rendered || !frame) return;
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>${rendered.css.replace(/html,body|body/g, '.b')}</style><div class="b">${rendered.body}</div>`;
    // Nella copia fuori schermo il lazy loading non partirebbe: servono le dimensioni finali.
    root.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    document.body.append(host);
    const inner = root.querySelector('.b') as HTMLElement | null;
    const measure = () => {
      host.style.width = `${frame.clientWidth}px`;
      if (inner) setHeight(Math.min(Math.max(inner.scrollHeight + 4, 160), 20000));
    };
    measure();
    root.querySelectorAll('img').forEach((img) => {
      img.addEventListener('load', measure);
      img.addEventListener('error', measure);
    });
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    // Anche immagini e contenuti che cambiano dopo il primo rendering aggiornano l'altezza.
    if (inner) observer.observe(inner);
    return () => { observer.disconnect(); host.remove(); };
  }, [rendered]);

  const validSender = useMemo(() => normalizeImageSender(sender), [sender]);

  useEffect(() => {
    // No source document is mounted before both sanitization and the privacy decision.
    if (!shownHtml || mode !== 'html') {
      setRendered(null);
      return;
    }
    try {
      setRendered(mailHtmlDocument(shownHtml, allowImages, inlineImages));
    } catch {
      setRendered(null);
    }
  }, [shownHtml, allowImages, mode, inlineImages]);

  const changePreference = async (allow: boolean) => {
    try {
      // Revoking immediately replaces the iframe with its no-network version.
      setShowOnce(false);
      setLocallyBlocked(!allow);
      await preferences.setAllowed(sender, allow);
      toast.success(tr.saved);
    } catch {
      toast.error(tr.error);
    }
  };

  const showImageControls = !!html && mode === 'html' && !!rendered && (rendered.imageCount > 0 || alwaysAllowed);

  return (
    <div className="mt-3 min-w-0">
      {/* Consenso immagini a sinistra, scelta HTML / Solo testo a destra sulla stessa riga. */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        {showImageControls && (
          <div data-testid="mail-image-controls" className="min-w-0 flex-1 basis-56 space-y-2">
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              {allowImages ? <Image className="size-4 shrink-0 text-primary" /> : <ImageOff className="size-4 shrink-0" />}
              {allowImages ? (alwaysAllowed ? tr.allowed : tr.once) : tr.blocked}
            </p>
            <div className="flex flex-wrap gap-2">
              {!allowImages && <Button size="sm" variant="outline" disabled={preferences.loading || preferences.saving} onClick={() => { setLocallyBlocked(false); setShowOnce(true); }}><Image className="size-4" /> {tr.once}</Button>}
              <Button size="sm" variant="outline" disabled={preferences.loading || preferences.saving || !validSender} onClick={() => void changePreference(!alwaysAllowed)} className="h-auto min-h-8 max-w-full whitespace-normal text-left">
                {preferences.saving ? <Loader2 className="size-4 shrink-0 animate-spin" /> : alwaysAllowed ? <ImageOff className="size-4 shrink-0" /> : <Image className="size-4 shrink-0" />}
                {alwaysAllowed ? tr.block : tr.always}
              </Button>
            </div>
            {!allowImages && <p className="text-xs text-muted-foreground">{tr.privacy}</p>}
          </div>
        )}
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          {htmlQuery.isFetching && !html && <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> {tr.loading}</span>}
          {!html && !htmlQuery.isFetching && <span className="text-xs text-muted-foreground">{tr.unavailable}</span>}
          <div role="group" aria-label={tr.frame} data-testid="mail-format-toggle" className="inline-flex items-center gap-1">
            <Button size="sm" variant={mode === 'html' && html ? 'secondary' : 'ghost'} disabled={!html} aria-pressed={mode === 'html' && !!html} onClick={() => setMode('html')}>
              <Code className="size-4" /> {tr.html}
            </Button>
            <Button size="sm" variant={mode === 'text' || !html ? 'secondary' : 'ghost'} aria-pressed={mode === 'text' || !html} onClick={() => setMode('text')}>
              <FileText className="size-4" /> {tr.text}
            </Button>
          </div>
        </div>
      </div>
      {html && mode === 'html' && rendered ? (
        <>
          <iframe
            title={tr.frame}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            ref={frameRef}
            srcDoc={rendered.document}
            style={{ height }}
            scrolling="auto"
            className="mail-document-frame block w-full rounded-md border border-border"
          />
        </>
      ) : <MailBodyText text={shownText} {...(className ? { className } : {})} />}
    </div>
  );
}