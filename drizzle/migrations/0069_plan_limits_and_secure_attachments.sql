ALTER TABLE public.attachments
  ADD COLUMN IF NOT EXISTS encryption_version smallint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS cipher_id uuid,
  ADD COLUMN IF NOT EXISTS encrypted_metadata text,
  ADD COLUMN IF NOT EXISTS nonce_prefix text,
  ADD COLUMN IF NOT EXISTS chunk_count integer,
  ADD COLUMN IF NOT EXISTS plain_size_bytes bigint,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

ALTER TABLE public.secure_threads
  ADD COLUMN IF NOT EXISTS expiry_days integer NOT NULL DEFAULT 30;

CREATE TABLE public.secure_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.secure_threads(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  size_bytes bigint NOT NULL,
  plain_size_bytes bigint NOT NULL,
  iv text NOT NULL,
  encrypted_metadata text NOT NULL,
  nonce_prefix text NOT NULL,
  chunk_count integer NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX secure_attachments_thread_idx ON public.secure_attachments(thread_id);
CREATE INDEX secure_attachments_owner_idx ON public.secure_attachments(owner_id);
CREATE INDEX secure_attachments_expiry_idx ON public.secure_attachments(expires_at);
GRANT SELECT ON public.secure_attachments TO authenticated;
GRANT ALL ON public.secure_attachments TO service_role;
ALTER TABLE public.secure_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read secure attachments" ON public.secure_attachments
  FOR SELECT TO authenticated USING (owner_id = auth.uid());

CREATE OR REPLACE FUNCTION public.plan_quota_bytes(_plan public.plan_tier)
RETURNS bigint LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT CASE _plan
    WHEN 'free' THEN 10737418240::bigint
    WHEN 'top' THEN 16106127360::bigint
    WHEN 'pro' THEN 42949672960::bigint
  END
$function$;

CREATE OR REPLACE FUNCTION public.mailbox_storage_bytes()
RETURNS bigint LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public'
AS $function$
  SELECT (
    COALESCE((SELECT SUM(
      COALESCE(octet_length(ciphertext), 0) + COALESCE(octet_length(encrypted_aes_key), 0) +
      COALESCE(octet_length(sender_ciphertext), 0) + COALESCE(octet_length(sender_encrypted_aes_key), 0) +
      COALESCE(octet_length(plain_subject), 0) + COALESCE(octet_length(plain_body), 0) +
      COALESCE(octet_length(html_envelope::text), 0)
    ) FROM public.messages), 0)
    + COALESCE((SELECT SUM(size_bytes) FROM public.attachments), 0)
    + COALESCE((SELECT SUM(size_bytes) FROM public.secure_attachments), 0)
  )::bigint
$function$;

CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT (COALESCE((SELECT SUM(
  COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
  COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
  COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0) +
  COALESCE(octet_length(html_envelope::text),0)
 ) FROM public.messages WHERE (sender_id = _user_id AND sender_purged_at IS NULL)
    OR (recipient_id = _user_id AND recipient_purged_at IS NULL)),0)
 + COALESCE((SELECT SUM(a.size_bytes) FROM public.attachments a WHERE (a.owner_id = _user_id OR a.recipient_id = _user_id)
    AND NOT EXISTS (SELECT 1 FROM public.messages m WHERE m.id = a.message_id
      AND ((m.sender_id = _user_id AND m.sender_purged_at IS NOT NULL)
        OR (m.recipient_id = _user_id AND m.recipient_purged_at IS NOT NULL)))),0)
 + COALESCE((SELECT SUM(s.size_bytes) FROM public.secure_attachments s WHERE s.owner_id = _user_id),0))::bigint
$function$;

CREATE OR REPLACE FUNCTION public.validate_user_alias()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  h text;
  addr text := lower(trim(new.address));
  dom text := lower(split_part(addr, '@', 2));
  canon text;
  v_domain_id uuid;
  v_plan public.plan_tier;
  v_max_aliases int;
begin
  if new.user_id = '083da989-e27f-482d-872e-41ef85e0fdf3'
     or exists (select 1 from public.user_roles r where r.user_id = new.user_id and r.role::text in ('admin','manager')) then
    v_max_aliases := 100;
  else
    select p.plan into v_plan
      from public.user_plans p
     where p.user_id = new.user_id
       and (p.expires_at is null or p.expires_at > now());
    v_max_aliases := case coalesce(v_plan, 'free'::public.plan_tier)
                       when 'top' then 4
                       when 'pro' then 10
                       else 0 end;
  end if;

  if dom in ('mailcripty.com', 'mailcripty.eu') then
    new.org_domain_id := null;
  else
    select d.id into v_domain_id
      from public.org_domains d
      join public.org_members m on m.org_id = d.org_id
     where d.domain = dom and d.status = 'active'
       and m.user_id = new.user_id and m.status = 'active';
    if v_domain_id is null then
      raise exception 'Gli alias devono terminare con @mailcripty.com, @mailcripty.eu o con un dominio aziendale attivo del tuo account';
    end if;
    new.org_domain_id := v_domain_id;
  end if;

  h := split_part(addr, '@', 1);
  if new.org_domain_id is null then
    if h !~ '^[a-z0-9][a-z0-9.]{1,28}[a-z0-9]$' or h ~ '\.\.' then
      raise exception 'Prefisso alias non valido';
    end if;
  else
    if h !~ '^[a-z0-9][a-z0-9._-]{1,63}[a-z0-9]$' then
      raise exception 'Prefisso alias non valido';
    end if;
  end if;

  canon := public.mc_canon_address(addr);
  if new.org_domain_id is null and exists (
    select 1 from public.reserved_handles
     where replace(lower(handle), '.', '') = replace(h, '.', '')
  ) then
    raise exception 'Alias riservato';
  end if;
  if exists (
    select 1 from public.profiles
    where public.mc_canon_address(mailcripty_address) = canon
       or public.mc_canon_address(email) = canon
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if exists (
    select 1 from public.org_members
    where public.mc_canon_address(address) = canon and user_id <> new.user_id
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if exists (
    select 1 from public.user_aliases
    where public.mc_canon_address(address) = canon and id <> new.id
  ) then
    raise exception 'Indirizzo gia in uso';
  end if;
  if (select count(*) from public.user_aliases where user_id = new.user_id) >= v_max_aliases
     and tg_op = 'INSERT' then
    if v_max_aliases = 0 then
      raise exception 'Gli alias sono disponibili dal piano TOP (4 alias) e PRO (10 alias)';
    else
      raise exception 'Hai gia raggiunto il massimo di % alias del tuo piano', v_max_aliases;
    end if;
  end if;
  new.address := addr;
  return new;
end;
$function$;
