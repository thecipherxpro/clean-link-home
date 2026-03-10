
-- Customer payment cards (storing card metadata only, not actual card numbers)
CREATE TABLE public.payment_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  brand text NOT NULL DEFAULT 'visa',
  last_four text NOT NULL,
  exp_month smallint NOT NULL,
  exp_year smallint NOT NULL,
  cardholder_name text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  stripe_payment_method_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own cards" ON public.payment_cards FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users insert own cards" ON public.payment_cards FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own cards" ON public.payment_cards FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Users delete own cards" ON public.payment_cards FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Customer transactions (charges, refunds, failures)
CREATE TYPE public.customer_txn_status AS ENUM ('succeeded', 'failed', 'pending', 'refunded');

CREATE TABLE public.customer_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  booking_id uuid REFERENCES public.bookings(id),
  payment_card_id uuid REFERENCES public.payment_cards(id) ON DELETE SET NULL,
  amount numeric NOT NULL,
  status customer_txn_status NOT NULL DEFAULT 'pending',
  description text,
  failure_reason text,
  stripe_charge_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.customer_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers view own txns" ON public.customer_transactions FOR SELECT TO authenticated
  USING (customer_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- Provider payout info (KYC data)
CREATE TABLE public.provider_payout_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  iban text NOT NULL,
  legal_full_name text NOT NULL,
  street text NOT NULL,
  city text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'PT',
  date_of_birth date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.provider_payout_info ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers view own payout info" ON public.provider_payout_info FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Providers insert own payout info" ON public.provider_payout_info FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "Providers update own payout info" ON public.provider_payout_info FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-- Provider bi-weekly invoices
CREATE TYPE public.invoice_status AS ENUM ('pending', 'paid', 'cancelled');

CREATE TABLE public.provider_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  gross_amount numeric NOT NULL DEFAULT 0,
  platform_fee numeric NOT NULL DEFAULT 0,
  net_amount numeric NOT NULL DEFAULT 0,
  jobs_count integer NOT NULL DEFAULT 0,
  status invoice_status NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.provider_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers view own invoices" ON public.provider_invoices FOR SELECT TO authenticated
  USING (provider_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
