ALTER TABLE public.desktop_packages
  ADD COLUMN IF NOT EXISTS release_pq_signature text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS approval_pq_signature text NOT NULL DEFAULT '';