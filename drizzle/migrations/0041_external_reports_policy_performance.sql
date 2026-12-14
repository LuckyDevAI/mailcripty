DROP POLICY "Admins read external send log" ON public.external_send_log;
CREATE POLICY "Admins read external send log" ON public.external_send_log
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
DROP POLICY "Admins read external delivery reports" ON public.external_delivery_reports;
CREATE POLICY "Admins read external delivery reports" ON public.external_delivery_reports
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));