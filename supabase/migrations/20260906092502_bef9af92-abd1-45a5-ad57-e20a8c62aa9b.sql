CREATE OR REPLACE FUNCTION public.is_account_blocked(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_moderation
    WHERE user_id = _user_id AND (suspended OR mail_frozen)
  )
$$;

CREATE OR REPLACE FUNCTION public.enforce_account_moderation_messages()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.sender_id IS NOT NULL AND public.is_account_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.recipient_id IS NOT NULL AND public.is_account_blocked(NEW.recipient_id) THEN
    RAISE EXCEPTION 'Casella del destinatario sospesa o congelata: consegna non consentita'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_moderation_on_messages ON public.messages;
CREATE TRIGGER enforce_moderation_on_messages
BEFORE INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.enforce_account_moderation_messages();

CREATE OR REPLACE FUNCTION public.enforce_account_moderation_secure_threads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.sender_id IS NOT NULL AND public.is_account_blocked(NEW.sender_id) THEN
    RAISE EXCEPTION 'Account sospeso o posta congelata: invio non consentito'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_moderation_on_secure_threads ON public.secure_threads;
CREATE TRIGGER enforce_moderation_on_secure_threads
BEFORE INSERT ON public.secure_threads
FOR EACH ROW EXECUTE FUNCTION public.enforce_account_moderation_secure_threads();