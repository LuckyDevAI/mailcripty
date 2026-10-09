-- The storage meter used to download every message's ciphertext to add up lengths.
-- Compute the same total in Postgres instead: one tiny number back, RLS still applies
-- because the function runs as the calling user (security invoker).
create or replace function public.mailbox_storage_bytes()
returns bigint
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    sum(
      coalesce(octet_length(ciphertext), 0)
      + coalesce(octet_length(encrypted_aes_key), 0)
      + coalesce(octet_length(sender_ciphertext), 0)
      + coalesce(octet_length(sender_encrypted_aes_key), 0)
    )::bigint,
    0
  )
  from public.messages;
$$;

comment on function public.mailbox_storage_bytes() is
  'Bytes of encrypted message envelopes visible to the current user; feeds the storage meter.';

revoke all on function public.mailbox_storage_bytes() from public, anon, authenticated;
grant execute on function public.mailbox_storage_bytes() to authenticated, service_role;