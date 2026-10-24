import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Code, Image, ImageOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { decryptMessage, type EncryptedMessage } from '@/lib/crypto';
import { mailHtmlDocument } from '@/lib/mail-html';
import { normalizeImageSender, senderImagesAllowed } from '@/lib/mail-image-policy';
import { useMailViewText } from '@/lib/i18n-mail-view';
import { Button } from '@/components/ui/button';
import { MailBodyText } from '@/components/mail/MailBodyText';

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
};

function readEnvelope(value: unknown): EncryptedMessage | null {
  if (!value || typeof value !== 'object') return null;
  if (!('iv' in value) || !('ciphertext' in value) || !('encryptedAesKey' in value)) return null;
  if (typeof value.iv !== 'string' || typeof value.ciphertext !== 'string' || typeof value.encryptedAesKey !== 'string') return null;
  return { iv: value.iv, ciphertext: value.ciphertext, encryptedAesKey: value.encryptedAesKey };
}

export function MailHtmlBody({ messageId, userId, sender, text, privateKey, preferences, originalHtml, canLoadHtml = true, className }: MailHtmlBodyProps) {
  const tr = useMailViewText();
  const [mode, setMode] = useState<'html' | 'text'>('html');
  const [showOnce, setShowOnce] = useState(false);
  const [locallyBlocked, setLocallyBlocked] = useState(false);
  const [rendered, setRendered] = useState<{ document: string; imageCount: number } | null>(null);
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
  const alwaysAllowed = senderImagesAllowed(sender, preferences.allowedSenders);
  const allowImages = !locallyBlocked && !preferences.loading && (alwaysAllowed || showOnce);
  const validSender = useMemo(() => normalizeImageSender(sender), [sender]);

  useEffect(() => {
    // No source document is mounted before both sanitization and the privacy decision.
    if (!html || mode !== 'html') {
      setRendered(null);
      return;
    }
    try {
      setRendered(mailHtmlDocument(html, allowImages));
    } catch {
      setRendered(null);
    }
  }, [html, allowImages, mode]);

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

  return (
    <div className="mt-3 min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label={tr.frame} className="inline-flex items-center gap-1">
          <Button size="sm" variant={mode === 'html' && html ? 'secondary' : 'ghost'} disabled={!html} aria-pressed={mode === 'html' && !!html} onClick={() => setMode('html')}>
            <Code className="size-4" /> {tr.html}
          </Button>
          <Button size="sm" variant={mode === 'text' || !html ? 'secondary' : 'ghost'} aria-pressed={mode === 'text' || !html} onClick={() => setMode('text')}>
            <FileText className="size-4" /> {tr.text}
          </Button>
        </div>
        {htmlQuery.isFetching && !html && <span role="status" className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> {tr.loading}</span>}
        {!html && !htmlQuery.isFetching && <span className="text-xs text-muted-foreground">{tr.unavailable}</span>}
      </div>
      {html && mode === 'html' && rendered ? (
        <>
          {(rendered.imageCount > 0 || alwaysAllowed) && (
            <div className="mb-3 space-y-2 border-y border-border py-2">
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
          <iframe
            title={tr.frame}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            srcDoc={rendered.document}
            className="mail-document-frame block h-[min(65vh,640px)] min-h-64 w-full rounded-md border border-border"
          />
        </>
      ) : <MailBodyText text={text} {...(className ? { className } : {})} />}
    </div>
  );
}