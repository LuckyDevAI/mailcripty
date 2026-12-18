import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { normalizeImageSender } from '@/lib/mail-image-policy';

type SenderTable = 'mail_image_senders' | 'mail_text_senders';

/** One account-scoped list of exact sender addresses; presence in the list is the saved choice. */
function useSenderList(table: SenderTable, userId: string | null) {
  const queryClient = useQueryClient();
  const queryKey = [table, userId];
  const query = useQuery({
    queryKey,
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from(table).select('sender_email').eq('user_id', userId);
      if (error) throw new Error('Sender preferences unavailable');
      return (data ?? []).map((row) => row.sender_email);
    },
  });
  const mutation = useMutation({
    mutationFn: async ({ sender, listed }: { sender: string; listed: boolean }) => {
      const address = normalizeImageSender(sender);
      if (!userId || !address) throw new Error('Invalid sender');
      const { error } = listed
        ? await supabase.from(table).upsert({ user_id: userId, sender_email: address }, { onConflict: 'user_id,sender_email', ignoreDuplicates: true })
        : await supabase.from(table).delete().eq('user_id', userId).eq('sender_email', address);
      if (error) throw new Error('Sender preferences not saved');
      queryClient.setQueryData<string[]>(queryKey, (previous = []) => listed
        ? [...new Set([...previous, address])]
        : previous.filter((item) => item !== address));
    },
  });
  return {
    senders: query.data ?? [],
    loading: query.isPending || !userId,
    saving: mutation.isPending,
    set: (sender: string, listed: boolean) => mutation.mutateAsync({ sender, listed }),
  };
}

/** Account-scoped, synchronized preferences; never a domain-wide or global allowlist. */
export function useMailImageSenders(userId: string | null) {
  const images = useSenderList('mail_image_senders', userId);
  const text = useSenderList('mail_text_senders', userId);
  return {
    allowedSenders: images.senders,
    textSenders: text.senders,
    loading: images.loading || text.loading,
    saving: images.saving || text.saving,
    setAllowed: images.set,
    setTextOnly: text.set,
  };
}
