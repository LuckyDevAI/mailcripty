ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS reading_pane text NOT NULL DEFAULT 'right';

ALTER TABLE public.user_settings
  ADD CONSTRAINT user_settings_reading_pane_check
  CHECK (reading_pane IN ('right','bottom','expanded'));