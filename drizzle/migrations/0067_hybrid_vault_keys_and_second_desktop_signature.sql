ALTER TABLE public.desktop_packages ADD COLUMN IF NOT EXISTS second_signature text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION private.profiles_protect_vault()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
DECLARE
  old_key jsonb; new_key jsonb; mark text; upgrade boolean := false;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;

  IF NEW.public_key_jwk IS NOT NULL THEN
    BEGIN
      new_key := NEW.public_key_jwk::jsonb;
    EXCEPTION WHEN others THEN
      RAISE EXCEPTION 'Chiave pubblica non valida';
    END;
  END IF;

  IF OLD.public_key_jwk IS NOT NULL AND OLD.encrypted_private_key IS NOT NULL THEN
    IF NEW.public_key_jwk IS DISTINCT FROM OLD.public_key_jwk THEN
      old_key := OLD.public_key_jwk::jsonb;
      -- Unica modifica ammessa: aggiungere ML-KEM alla stessa chiave RSA, rinnovando anche il Kit.
      upgrade := new_key IS NOT NULL
        AND old_key->>'n' IS NOT NULL
        AND new_key->>'n' = old_key->>'n' AND new_key->>'e' = old_key->>'e'
        AND NOT (old_key ? 'mlkem768')
        AND length(new_key->>'mlkem768') = 1580
        AND NEW.recovery_encrypted_private_key IS NOT NULL;
    END IF;
    IF NEW.encrypted_private_key IS NULL
       OR (NEW.public_key_jwk IS DISTINCT FROM OLD.public_key_jwk AND upgrade IS NOT TRUE) THEN
      RAISE EXCEPTION 'Le chiavi di una cassetta protetta non possono essere sostituite';
    END IF;
  END IF;

  -- Una copia senza la parte ML-KEM (scheda rimasta aperta, vecchio backup) renderebbe illeggibili i messaggi v3.
  IF new_key ? 'mlkem768' THEN
    mark := encode(sha256(convert_to(new_key->>'mlkem768', 'UTF8')), 'hex');
    IF (NEW.encrypted_private_key IS NOT NULL AND NEW.encrypted_private_key->>'pq' IS DISTINCT FROM mark)
       OR (NEW.recovery_encrypted_private_key IS NOT NULL AND NEW.recovery_encrypted_private_key->>'pq' IS DISTINCT FROM mark) THEN
      RAISE EXCEPTION 'Questa copia della chiave privata non contiene la protezione aggiornata: ricarica la pagina';
    END IF;
  END IF;
  RETURN NEW;
END $$;