
-- Enums
CREATE TYPE public.app_role AS ENUM ('admin', 'customer', 'provider');
CREATE TYPE public.booking_status AS ENUM ('posted', 'applied', 'accepted', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.application_status AS ENUM ('pending', 'accepted', 'rejected');
CREATE TYPE public.property_type AS ENUM ('apartment', 'house');
CREATE TYPE public.package_type AS ENUM ('bachelor', '1bed', '2bed', '3bed', '4bed');
CREATE TYPE public.country_code AS ENUM ('PT', 'CA');
CREATE TYPE public.transaction_type AS ENUM ('earning', 'withdrawal', 'refund');

-- User roles table (separate from profiles per security requirement)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  avatar_url TEXT,
  country country_code,
  language TEXT NOT NULL DEFAULT 'en',
  bio TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Addresses (up to 5 per customer)
CREATE TABLE public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  label TEXT NOT NULL DEFAULT 'Home',
  contact_name TEXT,
  contact_phone TEXT,
  is_self BOOLEAN NOT NULL DEFAULT true,
  street TEXT NOT NULL,
  city TEXT NOT NULL,
  state_province TEXT,
  postal_code TEXT NOT NULL,
  country country_code NOT NULL,
  property_type property_type NOT NULL DEFAULT 'apartment',
  num_bedrooms INTEGER NOT NULL DEFAULT 1,
  has_pets BOOLEAN NOT NULL DEFAULT false,
  instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- Packages/pricing (admin-managed, per country)
CREATE TABLE public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_type package_type NOT NULL,
  country country_code NOT NULL,
  name_en TEXT NOT NULL,
  name_pt TEXT NOT NULL,
  description_en TEXT,
  description_pt TEXT,
  base_price NUMERIC(10,2) NOT NULL,
  base_time_minutes INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(package_type, country)
);
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;

-- Extras pricing
CREATE TABLE public.extras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en TEXT NOT NULL,
  name_pt TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  time_minutes INTEGER NOT NULL DEFAULT 20,
  country country_code NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.extras ENABLE ROW LEVEL SECURITY;

-- Bookings
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  address_id UUID REFERENCES public.addresses(id) NOT NULL,
  package_id UUID REFERENCES public.packages(id) NOT NULL,
  provider_id UUID REFERENCES auth.users(id),
  status booking_status NOT NULL DEFAULT 'posted',
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  total_time_minutes INTEGER NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  extras JSONB DEFAULT '[]',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Job applications
CREATE TABLE public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
  provider_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status application_status NOT NULL DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(booking_id, provider_id)
);
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

-- Messages/Chat
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Wallet
CREATE TABLE public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  balance NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

-- Transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID REFERENCES public.wallets(id) ON DELETE CASCADE NOT NULL,
  booking_id UUID REFERENCES public.bookings(id),
  type transaction_type NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- ========== HELPER FUNCTIONS ==========

-- Check if user has a specific role (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Trigger to auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, first_name, last_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  );
  
  -- Insert role from metadata
  IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, (NEW.raw_user_meta_data->>'role')::app_role);
  END IF;
  
  -- Create wallet for providers
  IF NEW.raw_user_meta_data->>'role' = 'provider' THEN
    INSERT INTO public.wallets (user_id) VALUES (NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_packages_updated_at BEFORE UPDATE ON public.packages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_job_applications_updated_at BEFORE UPDATE ON public.job_applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ========== RLS POLICIES ==========

-- user_roles policies
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "System inserts roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') OR user_id = auth.uid());
CREATE POLICY "Admins manage roles" ON public.user_roles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- profiles policies
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Providers viewable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (
  public.has_role((SELECT user_id FROM public.profiles WHERE id = profiles.id), 'provider')
);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- addresses policies
CREATE POLICY "Users view own addresses" ON public.addresses FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users insert own addresses" ON public.addresses FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own addresses" ON public.addresses FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users delete own addresses" ON public.addresses FOR DELETE TO authenticated USING (user_id = auth.uid());

-- packages policies (everyone can read, admins manage)
CREATE POLICY "Everyone reads packages" ON public.packages FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert packages" ON public.packages FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update packages" ON public.packages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete packages" ON public.packages FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- extras policies
CREATE POLICY "Everyone reads extras" ON public.extras FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert extras" ON public.extras FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update extras" ON public.extras FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- bookings policies
CREATE POLICY "Customers view own bookings" ON public.bookings FOR SELECT TO authenticated USING (
  customer_id = auth.uid() OR provider_id = auth.uid() OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Providers view posted bookings" ON public.bookings FOR SELECT TO authenticated USING (
  status = 'posted' AND public.has_role(auth.uid(), 'provider')
);
CREATE POLICY "Customers create bookings" ON public.bookings FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() AND public.has_role(auth.uid(), 'customer'));
CREATE POLICY "Booking participants update" ON public.bookings FOR UPDATE TO authenticated USING (
  customer_id = auth.uid() OR provider_id = auth.uid() OR public.has_role(auth.uid(), 'admin')
);

-- job_applications policies
CREATE POLICY "View applications" ON public.job_applications FOR SELECT TO authenticated USING (
  provider_id = auth.uid() OR
  EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND customer_id = auth.uid()) OR
  public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Providers apply" ON public.job_applications FOR INSERT TO authenticated WITH CHECK (
  provider_id = auth.uid() AND public.has_role(auth.uid(), 'provider')
);
CREATE POLICY "Update applications" ON public.job_applications FOR UPDATE TO authenticated USING (
  provider_id = auth.uid() OR
  EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND customer_id = auth.uid()) OR
  public.has_role(auth.uid(), 'admin')
);

-- messages policies
CREATE POLICY "View messages" ON public.messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND (customer_id = auth.uid() OR provider_id = auth.uid())) OR
  public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Send messages" ON public.messages FOR INSERT TO authenticated WITH CHECK (
  sender_id = auth.uid() AND
  EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND (customer_id = auth.uid() OR provider_id = auth.uid()))
);

-- wallets policies
CREATE POLICY "View own wallet" ON public.wallets FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Insert own wallet" ON public.wallets FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- transactions policies
CREATE POLICY "View own transactions" ON public.transactions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.wallets WHERE id = wallet_id AND user_id = auth.uid()) OR
  public.has_role(auth.uid(), 'admin')
);

-- ========== SEED PACKAGES ==========
INSERT INTO public.packages (package_type, country, name_en, name_pt, description_en, description_pt, base_price, base_time_minutes) VALUES
('bachelor', 'PT', 'Bachelor Package', 'Pacote Estúdio', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 60.00, 90),
('bachelor', 'CA', 'Bachelor Package', 'Pacote Estúdio', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 80.00, 90),
('1bed', 'PT', '1 Bedroom Package', 'Pacote 1 Quarto', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 80.00, 120),
('1bed', 'CA', '1 Bedroom Package', 'Pacote 1 Quarto', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 100.00, 120),
('2bed', 'PT', '2 Bedroom Package', 'Pacote 2 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 100.00, 150),
('2bed', 'CA', '2 Bedroom Package', 'Pacote 2 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 130.00, 150),
('3bed', 'PT', '3 Bedroom Package', 'Pacote 3 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 120.00, 180),
('3bed', 'CA', '3 Bedroom Package', 'Pacote 3 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 160.00, 180),
('4bed', 'PT', '4 Bedroom Package', 'Pacote 4 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 140.00, 210),
('4bed', 'CA', '4 Bedroom Package', 'Pacote 4 Quartos', 'Kitchen, bathroom, living room, surfaces, vacuuming', 'Cozinha, casa de banho, sala, superfícies, aspiração', 190.00, 210);

-- Seed extras
INSERT INTO public.extras (name_en, name_pt, price, time_minutes, country) VALUES
('Drawer Cleaning (per room)', 'Limpeza de Gavetas (por quarto)', 15.00, 20, 'PT'),
('Storage Cleaning', 'Limpeza de Arrecadação', 15.00, 20, 'PT'),
('Blinds Cleaning', 'Limpeza de Estores', 15.00, 20, 'PT'),
('Window Cleaning', 'Limpeza de Janelas', 15.00, 20, 'PT'),
('Drawer Cleaning (per room)', 'Limpeza de Gavetas (por quarto)', 20.00, 20, 'CA'),
('Storage Cleaning', 'Limpeza de Arrecadação', 20.00, 20, 'CA'),
('Blinds Cleaning', 'Limpeza de Estores', 20.00, 20, 'CA'),
('Window Cleaning', 'Limpeza de Janelas', 20.00, 20, 'CA');
