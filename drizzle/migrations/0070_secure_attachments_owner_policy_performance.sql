DROP POLICY IF EXISTS "Owners read secure attachments" ON public.secure_attachments;
CREATE POLICY "Owners read secure attachments" ON public.secure_attachments
  FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()));