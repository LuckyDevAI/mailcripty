CREATE POLICY "send holds mfa" ON public.scheduled_send_holds AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.is_mfa_session_verified()) WITH CHECK (public.is_mfa_session_verified());