CREATE TABLE public.billing_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_type text NOT NULL DEFAULT 'privato' CHECK (customer_type IN ('privato','azienda')),
  full_name text NOT NULL,
  company_name text,
  tax_code text,
  vat_number text,
  sdi_code text,
  pec text,
  address text NOT NULL,
  postal_code text NOT NULL,
  city text NOT NULL,
  province text,
  country text NOT NULL DEFAULT 'IT',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.billing_profiles TO authenticated;
GRANT ALL ON public.billing_profiles TO service_role;
ALTER TABLE public.billing_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own billing select" ON public.billing_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own billing insert" ON public.billing_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own billing update" ON public.billing_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER billing_profiles_updated BEFORE UPDATE ON public.billing_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();