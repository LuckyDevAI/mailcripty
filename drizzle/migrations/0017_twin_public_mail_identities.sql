-- Public domains share an identity; no alias rows or account keys are duplicated.
-- Abort on cross-domain ownership conflicts, preserving historical same-domain alias routing.
DO $$ BEGIN
 IF EXISTS (WITH claims AS (
 SELECT id AS owner, email AS address FROM public.profiles UNION ALL
 SELECT id, mailcripty_address FROM public.profiles UNION ALL
 SELECT user_id, address FROM public.user_aliases UNION ALL
 SELECT user_id, address FROM public.org_members
 ) SELECT 1 FROM claims a JOIN claims b ON a.owner<>b.owner
 AND lower(split_part(a.address,'@',2)) IN ('mailcripty.com','mailcripty.eu')
 AND lower(split_part(b.address,'@',2)) IN ('mailcripty.com','mailcripty.eu')
 AND lower(split_part(a.address,'@',2))<>lower(split_part(b.address,'@',2))
 AND replace(lower(split_part(a.address,'@',1)),'.','')=replace(lower(split_part(b.address,'@',1)),'.',''))
 THEN RAISE EXCEPTION 'Twin-domain ownership conflict; no identities changed'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.mc_canon_address(_addr text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE WHEN lower(split_part(trim(coalesce(_addr,'')),'@',2)) IN ('mailcripty.com','mailcripty.eu')
 THEN replace(lower(split_part(trim(coalesce(_addr,'')),'@',1)),'.','') || '@mailcripty.com'
 ELSE lower(trim(coalesce(_addr,''))) END
$$;
REINDEX INDEX public.profiles_canon_address_uidx;
REINDEX INDEX public.user_aliases_canon_address_uidx;
-- Existing availability, login and inbound functions reuse mc_canon_address.
CREATE OR REPLACE FUNCTION public.lookup_recipient(_address text)
RETURNS TABLE(id uuid,email text,public_key_jwk text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=public.resolve_inbound_recipient(_address);
BEGIN
 RETURN QUERY SELECT p.id,lower(trim(_address)),p.public_key_jwk FROM public.profiles p
 WHERE p.id=uid AND p.public_key_jwk IS NOT NULL;
END $$;
REVOKE ALL ON FUNCTION public.lookup_recipient(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_recipient(text) TO service_role;
-- Serialize identity claims across tables; immutable historical claims remain usable.
CREATE OR REPLACE FUNCTION public.guard_twin_mail_claim() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE row_data jsonb:=to_jsonb(NEW); old_data jsonb; uid uuid; addr text; previous text; canon text;
BEGIN
 IF TG_OP='UPDATE' THEN old_data:=to_jsonb(OLD); END IF;
 uid:=coalesce(row_data->>'user_id',row_data->>'id')::uuid;
 FOR addr IN SELECT value FROM jsonb_array_elements_text(
 CASE WHEN TG_TABLE_NAME='profiles' THEN jsonb_build_array(row_data->>'email',row_data->>'mailcripty_address')
 ELSE jsonb_build_array(row_data->>'address') END) LOOP
  IF lower(split_part(coalesce(addr,''),'@',2)) NOT IN ('mailcripty.com','mailcripty.eu') THEN CONTINUE; END IF;
  canon:=public.mc_canon_address(addr);
  IF TG_OP='UPDATE' AND uid=coalesce(old_data->>'user_id',old_data->>'id')::uuid AND (
   (TG_TABLE_NAME='profiles' AND canon IN (public.mc_canon_address(old_data->>'email'),public.mc_canon_address(old_data->>'mailcripty_address')))
   OR (TG_TABLE_NAME<>'profiles' AND canon=public.mc_canon_address(old_data->>'address'))
  ) THEN CONTINUE; END IF;
  PERFORM pg_advisory_xact_lock(82734114);
  IF EXISTS(SELECT 1 FROM public.profiles p WHERE p.id<>uid AND
    (public.mc_canon_address(p.email)=canon OR public.mc_canon_address(p.mailcripty_address)=canon))
   OR EXISTS(SELECT 1 FROM public.user_aliases a WHERE a.user_id<>uid AND public.mc_canon_address(a.address)=canon)
   OR EXISTS(SELECT 1 FROM public.org_members m WHERE m.user_id<>uid AND public.mc_canon_address(m.address)=canon)
  THEN RAISE EXCEPTION 'Indirizzo già assegnato: il prefisso è riservato su .com e .eu'; END IF;
 END LOOP;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_twin_mail_claim() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER a_guard_twin_profile BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_twin_mail_claim();
CREATE TRIGGER a_guard_twin_alias BEFORE INSERT OR UPDATE ON public.user_aliases FOR EACH ROW EXECUTE FUNCTION public.guard_twin_mail_claim();
CREATE TRIGGER a_guard_twin_member BEFORE INSERT OR UPDATE ON public.org_members FOR EACH ROW EXECUTE FUNCTION public.guard_twin_mail_claim();
NOTIFY pgrst,'reload schema';