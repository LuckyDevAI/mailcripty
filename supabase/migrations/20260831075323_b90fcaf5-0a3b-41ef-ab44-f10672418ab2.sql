DROP POLICY IF EXISTS "Owner uploads attachments" ON storage.objects;
CREATE POLICY "Owner uploads attachments" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Owner deletes attachments" ON storage.objects;
CREATE POLICY "Owner deletes attachments" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Participants read attachment files" ON storage.objects;
CREATE POLICY "Participants read attachment files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'attachments'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR EXISTS (
        SELECT 1 FROM public.attachments a
        WHERE a.storage_path = storage.objects.name
          AND (a.owner_id = auth.uid() OR a.recipient_id = auth.uid())
      )
    )
  );