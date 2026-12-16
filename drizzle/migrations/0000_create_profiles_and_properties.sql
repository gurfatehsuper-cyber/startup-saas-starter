CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  address text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'evaluating' CHECK (status IN ('evaluating', 'owned')),
  purchase_price numeric NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  down_payment numeric NOT NULL DEFAULT 0 CHECK (down_payment >= 0),
  interest_rate numeric NOT NULL DEFAULT 0 CHECK (interest_rate >= 0 AND interest_rate <= 100),
  loan_term_years numeric NOT NULL DEFAULT 30 CHECK (loan_term_years > 0 AND loan_term_years <= 50),
  monthly_rent numeric NOT NULL DEFAULT 0 CHECK (monthly_rent >= 0),
  annual_property_tax numeric NOT NULL DEFAULT 0 CHECK (annual_property_tax >= 0),
  annual_insurance numeric NOT NULL DEFAULT 0 CHECK (annual_insurance >= 0),
  monthly_maintenance numeric NOT NULL DEFAULT 0 CHECK (monthly_maintenance >= 0),
  management_fee_pct numeric NOT NULL DEFAULT 0 CHECK (management_fee_pct >= 0 AND management_fee_pct <= 100),
  vacancy_rate numeric NOT NULL DEFAULT 0 CHECK (vacancy_rate >= 0 AND vacancy_rate <= 100),
  monthly_hoa numeric NOT NULL DEFAULT 0 CHECK (monthly_hoa >= 0),
  closing_costs numeric NOT NULL DEFAULT 0 CHECK (closing_costs >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX properties_user_created_idx ON public.properties (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.properties TO authenticated;
GRANT ALL ON public.properties TO service_role;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own properties" ON public.properties FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own properties" ON public.properties FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own properties" ON public.properties FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own properties" ON public.properties FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER properties_set_updated_at BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();