import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, ImageOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { decryptMessage, messageEnvelope, type EncryptedMessage } from '@/lib/crypto';
import { mailHtmlDocument, normalizeContentId, sanitizeMailHtml } from '@/lib/mail-html';
import { decryptAttachmentDataUrl, type AttachmentRow } from '@/lib/attachments';
import { normalizeImageSender, senderImagesAllowed, senderMailFormat } from '@/lib/mail-image-policy';
import { useMailViewText } from '@/lib/i18n-mail-view';
import { Switch } from '@/components/ui/switch';
import { MailBodyText } from '@/components/mail/MailBodyText';
import { MailImageTranslation, useOptionalMailTranslate } from '@/components/mail/MailTranslate';
import { mailOcrCopy } from '@/lib/mail-ocr-copy';
import { useI18n } from '@/lib/i18n';
import { isOcrAttachment, selectOcrImages, type OcrImage } from '@/lib/mail-ocr-policy';

type ImagePreferences = {
  allowedSenders: string[];
  textSenders: string[];
  loading: boolean;
  saving: boolean;
  setAllowed: (sender: string, allow: boolean) => Promise<unknown>;
  setTextOnly: (sender: string, textOnly: boolean) => Promise<unknown>;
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
  const { lang } = useI18n();
  const ocrCopy = mailOcrCopy(lang);
  // Formato scelto in questa lettura; altrimenti vale la scelta salvata per il mittente (HTML di default).
  const [modeChoice, setModeChoice] = useState<'html' | 'text' | null>(null);
  const mode = modeChoice ?? senderMailFormat(sender, preferences.textSenders);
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
  const getOcrImages = useCallback(async (): Promise<OcrImage[]> => {
    const images: OcrImage[] = [];
    const local: Record<string, string> = {};
    if (userId && privateKey) {
      const files = (inlineAttachments ?? []).filter((a) => isOcrAttachment(a.mime_type, a.size_bytes)).slice(0, 10);
      // One at a time: do not decrypt an entire mailbox or hold many large images.
      for (const file of files) {
        try {
          const src = await decryptAttachmentDataUrl(file, userId, privateKey);
          images.push({ name: file.filename, src });
          if (file.content_id) local[normalizeContentId(file.content_id)] = src;
        } catch { /* The existing attachment reader reports unreadable attachments. */ }
      }
    }
    if (html) {
      const template = document.createElement('template');
      template.innerHTML = sanitizeMailHtml(html, allowImages, local).html;
      for (const [index, image] of [...template.content.querySelectorAll('img')].entries()) {
        const src = image.getAttribute('src');
        if (src) images.push({ name: image.alt || `${ocrCopy.label} ${index + 1}`, src });
      }
    }
    return selectOcrImages(images);
  }, [userId, privateKey, inlineAttachments, html, allowImages, ocrCopy.label]);
  const setImageSource = translation?.setImageSource;
  useEffect(() => {
    setImageSource?.(getOcrImages);
    return () => setImageSource?.(null);
  }, [setImageSource, getOcrImages]);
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

  const changeImages = async (allow: boolean) => {
    // Revoking immediately replaces the iframe with its no-network version.
    setShowOnce(allow);
    setLocallyBlocked(!allow);
    // Senza un indirizzo mittente valido la scelta vale solo per questa lettura.
    if (!validSender) return;
    try {
      await preferences.setAllowed(sender, allow);
      toast.success(tr.saved);
    } catch {
      setShowOnce(false);
      setLocallyBlocked(true);
      toast.error(tr.error);
    }
  };

  const changeFormat = async (useHtml: boolean) => {
    setModeChoice(useHtml ? 'html' : 'text');
    if (!validSender) return;
    try {
      await preferences.setTextOnly(sender, !useHtml);
      toast.success(tr.saved);
    } catch {
      toast.error(tr.error);
    }
  };

  const showImageControls = !!html && mode === 'html' && !!rendered && (rendered.imageCount > 0 || alwaysAllowed);
  const htmlOn = mode === 'html' && !!html;
  const busy = preferences.loading || preferences.saving;

  return (
    <div className="mt-3 min-w-0">
      {/* Use the reading pane width: a desktop window can still have a narrow pane. */}
      <div className="mb-3 min-w-0 @container">
      <div data-testid="mail-display-controls" className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 rounded-lg border border-border/60 bg-muted/10 p-2 @min-[620px]:flex @min-[620px]:justify-between @min-[620px]:gap-3 @min-[620px]:px-3">
        {showImageControls && (
          <label data-testid="mail-image-controls" title={tr.privacy} className="col-start-1 row-start-1 flex min-w-0 cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
            {allowImages ? <Image className="hidden size-4 shrink-0 text-primary @min-[380px]:block" /> : <ImageOff className="hidden size-4 shrink-0 @min-[380px]:block" />}
            <span className={`min-w-0 truncate ${allowImages ? 'font-medium text-foreground' : ''}`}>{tr.download}</span>
            <Switch className="shrink-0" checked={allowImages} disabled={busy} onCheckedChange={(value) => void changeImages(value)} aria-label={tr.download} />
          </label>
        )}
        {translation && <label data-testid="mail-ocr-toggle" title={ocrCopy.privacy} className="col-span-2 row-start-2 flex min-w-0 cursor-pointer items-center gap-2 border-t border-border/40 pt-2 text-xs text-muted-foreground @min-[620px]:border-0 @min-[620px]:pt-0">
          <span className="min-w-0 whitespace-nowrap">{ocrCopy.label}</span>
          <Switch dir="ltr" className="shrink-0" checked={translation.imageEnabled} onCheckedChange={translation.setImageEnabled} aria-label={ocrCopy.label} />
          <span className={`whitespace-nowrap ${translation.imageEnabled ? 'font-medium text-foreground' : ''}`}>{ocrCopy.more}</span>
        </label>}
        <div className="col-start-2 row-start-1 ml-auto flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-1.5">
          {htmlQuery.isFetching && !html && <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> {tr.loading}</span>}
          {!html && !htmlQuery.isFetching && <span className="text-xs text-muted-foreground">{tr.unavailable}</span>}
          <label data-testid="mail-format-toggle" className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
            <span className={htmlOn ? '' : 'font-medium text-foreground'}>{tr.text}</span>
            <Switch className="shrink-0" checked={htmlOn} disabled={!html || busy} onCheckedChange={(value) => void changeFormat(value)} aria-label={tr.html} />
            <span className={htmlOn ? 'font-medium text-foreground' : ''}>{tr.html}</span>
          </label>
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
      <MailImageTranslation />
    </div>
  );
}