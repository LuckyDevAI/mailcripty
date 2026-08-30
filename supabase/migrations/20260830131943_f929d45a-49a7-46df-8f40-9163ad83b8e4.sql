CREATE OR REPLACE FUNCTION public.plan_quota_bytes(_plan plan_tier)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE _plan
    WHEN 'free' THEN 536870912::bigint
    WHEN 'pro' THEN 10737418240::bigint
    WHEN 'top' THEN 53687091200::bigint
  END
$function$;