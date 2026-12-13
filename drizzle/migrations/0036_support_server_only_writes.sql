REVOKE ALL ON public.support_tickets,public.support_request_limits FROM anon;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.support_tickets FROM authenticated;
REVOKE ALL ON public.support_request_limits FROM authenticated;
GRANT SELECT ON public.support_tickets TO authenticated;