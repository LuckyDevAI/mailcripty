import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { normalizeImageSender } from '@/lib/mail-image-policy';

/** Account-scoped, synchronized preferences; never a domain-wide or global allowlist. */
export function useMailImageSenders(userId: string | null) {
  const queryClient = useQueryClient();
  const queryKey = ['mail-image-senders', userId];
  const query = useQuery({
    queryKey,
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from('mail_image_senders').select('sender_email').eq('user_id', userId);
      if (error) throw new Error('Image preferences unavailable');
      return (data ?? []).map((row) => row.sender_email);
    },
  });
  const mutation = useMutation({
    mutationFn: async ({ sender, allow }: { sender: string; allow: boolean }) => {
      const address = normalizeImageSender(sender);
      if (!userId || !address) throw new Error('Invalid image sender');
      const { error } = allow
        ? await supabase.from('mail_image_senders').upsert({ user_id: userId, sender_email: address }, { onConflict: 'user_id,sender_email', ignoreDuplicates: true })
        : await supabase.from('mail_image_senders').delete().eq('user_id', userId).eq('sender_email', address);
      if (error) throw new Error('Image preferences not saved');
      queryClient.setQueryData<string[]>(queryKey, (previous = []) => allow
        ? [...new Set([...previous, address])]
        : previous.filter((item) => item !== address));
    },
  });
  return {
    allowedSenders: query.data ?? [],
    loading: query.isPending || !userId,
    saving: mutation.isPending,
    setAllowed: (sender: string, allow: boolean) => mutation.mutateAsync({ sender, allow }),
  };
}