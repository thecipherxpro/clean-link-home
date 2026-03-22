
-- Customer reviews table (providers rate customers)
CREATE TABLE public.customer_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id),
  provider_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(booking_id)
);

ALTER TABLE public.customer_reviews ENABLE ROW LEVEL SECURITY;

-- Anyone can read customer reviews
CREATE POLICY "Anyone can view customer reviews"
  ON public.customer_reviews FOR SELECT TO public USING (true);

-- Providers can insert reviews for their completed bookings
CREATE POLICY "Providers insert customer reviews"
  ON public.customer_reviews FOR INSERT TO authenticated
  WITH CHECK (
    provider_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = customer_reviews.booking_id
        AND bookings.provider_id = auth.uid()
        AND bookings.status = 'completed'
    )
  );

-- RPC: get_customer_rating
CREATE OR REPLACE FUNCTION public.get_customer_rating(_customer_id uuid)
  RETURNS TABLE(avg_rating numeric, review_count bigint)
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = 'public'
AS $$
  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0), COUNT(*)
  FROM public.customer_reviews WHERE customer_id = _customer_id;
$$;

-- Allow any authenticated user to view any profile (needed for public profile screen)
CREATE POLICY "Authenticated view any profile"
  ON public.profiles FOR SELECT TO authenticated USING (true);
