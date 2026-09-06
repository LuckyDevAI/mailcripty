GRANT SELECT, INSERT, UPDATE, DELETE ON public.spam_rules TO authenticated;

CREATE POLICY "Gli utenti autenticati leggono le regole antispam attive"
  ON public.spam_rules
  FOR SELECT
  TO authenticated
  USING (enabled = true);

CREATE POLICY "Gli amministratori inseriscono regole antispam"
  ON public.spam_rules
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Gli amministratori aggiornano regole antispam"
  ON public.spam_rules
  FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));