CREATE UNIQUE INDEX spam_feedback_one_verdict_per_message ON public.spam_feedback(user_id,message_id,verdict) WHERE message_id IS NOT NULL;
CREATE OR REPLACE FUNCTION private.attachments_protect_size()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE obj_size bigint;
BEGIN
 IF coalesce(current_setting('role',true),'') NOT IN ('authenticated','anon') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.storage_path IS DISTINCT FROM OLD.storage_path OR NEW.size_bytes IS DISTINCT FROM OLD.size_bytes THEN
   RAISE EXCEPTION 'Dimensione, percorso e proprietario di un allegato non sono modificabili';
  END IF;
  RETURN NEW;
 END IF;
 IF split_part(NEW.storage_path,'/',1) IS DISTINCT FROM (SELECT auth.uid())::text THEN RAISE EXCEPTION 'Il file allegato deve trovarsi nello spazio del proprietario'; END IF;
 SELECT (o.metadata->>'size')::bigint INTO obj_size FROM storage.objects o WHERE o.bucket_id='attachments' AND o.name=NEW.storage_path;
 IF NOT FOUND OR obj_size IS NULL OR obj_size<0 THEN RAISE EXCEPTION 'File allegato o dimensione non disponibili'; END IF;
 NEW.size_bytes:=obj_size;
 RETURN NEW;
END;
$function$;