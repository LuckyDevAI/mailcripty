import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useMailImageSenders } from '@/hooks/useMailImageSenders';
import { normalizeImageSender } from '@/lib/mail-image-policy';
import { useMailViewText } from '@/lib/i18n-mail-view';
import { useRulesText } from '@/lib/i18n-rules';

type Preferences = { textSenders: string[]; loading: boolean; saving: boolean; setTextOnly: (sender: string, textOnly: boolean) => Promise<unknown> };

export function MailFormatSettingsForm({ preferences }: { preferences: Preferences }) {
  const tr = useMailViewText();
  const rules = useRulesText();
  const [sender, setSender] = useState('');
  const busy = preferences.loading || preferences.saving;
  const save = async (address: string, textOnly: boolean) => {
    try {
      await preferences.setTextOnly(address, textOnly);
      if (textOnly) setSender('');
      toast.success(tr.saved);
    } catch { toast.error(tr.error); }
  };
  return <section data-testid="mail-format-settings" className="mt-4 min-w-0 border-t border-border pt-4">
    <h3 className="mb-3 text-sm font-medium">{tr.text} / {tr.html}</h3>
    <form className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      const address = normalizeImageSender(sender);
      if (address) void save(address, true);
    }}>
      <label className="min-w-0 text-xs text-muted-foreground">{rules('dFrom')}
        <Input type="email" required value={sender} onChange={(event) => setSender(event.target.value)} disabled={busy} className="mt-1" />
      </label>
      <Button type="submit" variant="outline" disabled={busy || !normalizeImageSender(sender)}>{tr.text}</Button>
    </form>
    <div className="mt-3 grid gap-2">
      {preferences.textSenders.map((address) => <div key={address} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border p-2">
        <span className="min-w-0 break-all text-sm">{address}<span className="block text-xs text-muted-foreground">{tr.text}</span></span>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => void save(address, false)} aria-label={`${tr.html}: ${address}`}>{tr.html}</Button>
      </div>)}
    </div>
  </section>;
}

export function MailFormatSettings({ userId }: { userId: string | null }) {
  const preferences = useMailImageSenders(userId);
  return <MailFormatSettingsForm preferences={preferences} />;
}