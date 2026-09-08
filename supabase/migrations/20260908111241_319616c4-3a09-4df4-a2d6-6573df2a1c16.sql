alter table public.messages add column if not exists archived_at timestamptz;
create index if not exists messages_archived_at_idx on public.messages (archived_at);