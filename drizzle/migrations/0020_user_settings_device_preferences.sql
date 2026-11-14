ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS preferred_edition text,
  ADD COLUMN IF NOT EXISTS analytics_consent text,
  ADD COLUMN IF NOT EXISTS analytics_consent_at timestamptz;
ALTER TABLE public.user_settings
  ADD CONSTRAINT user_settings_preferred_edition_check CHECK (preferred_edition IS NULL OR preferred_edition IN ('international','european')),
  ADD CONSTRAINT user_settings_analytics_consent_check CHECK (analytics_consent IS NULL OR analytics_consent IN ('granted','denied'));