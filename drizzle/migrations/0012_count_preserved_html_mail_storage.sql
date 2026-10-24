CREATE OR REPLACE FUNCTION public.storage_used_bytes(_user_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
 SELECT (COALESCE((SELECT SUM(
 COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) +
 COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) +
 COALESCE(octet_length(plain_subject),0) + COALESCE(octet_length(plain_body),0) +
 COALESCE(octet_length(html_envelope::text),0)
 ) FROM public.messages WHERE sender_id = _user_id OR recipient_id = _user_id),0)
 + COALESCE((SELECT SUM(size_bytes) FROM public.attachments WHERE owner_id = _user_id OR recipient_id = _user_id),0))::bigint
$function$;
CREATE OR REPLACE FUNCTION public.mailbox_storage_bytes()
RETURNS bigint LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $function$
 SELECT COALESCE(SUM(COALESCE(octet_length(ciphertext),0) + COALESCE(octet_length(encrypted_aes_key),0) + COALESCE(octet_length(sender_ciphertext),0) + COALESCE(octet_length(sender_encrypted_aes_key),0) + COALESCE(octet_length(html_envelope::text),0))::bigint,0) FROM public.messages
$function$;