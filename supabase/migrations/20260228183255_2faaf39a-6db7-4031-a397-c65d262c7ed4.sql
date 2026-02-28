
-- 1. Add new booking status enum values
ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'on_the_way' AFTER 'accepted';
ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'arrived' AFTER 'on_the_way';
ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'job_started' AFTER 'arrived';

-- 2. Create extra_time_request_status enum
CREATE TYPE public.extra_time_status AS ENUM ('pending', 'approved', 'rejected');

-- 3. Add columns to bookings table
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS job_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS extra_time_minutes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completion_photo_url text;

-- 4. Create extra_time_requests table
CREATE TABLE public.extra_time_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id),
  provider_id uuid NOT NULL,
  reason text NOT NULL,
  minutes integer NOT NULL DEFAULT 20,
  status extra_time_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz
);

ALTER TABLE public.extra_time_requests ENABLE ROW LEVEL SECURITY;

-- Provider can insert their own requests
CREATE POLICY "Providers insert extra time requests"
  ON public.extra_time_requests FOR INSERT
  WITH CHECK (provider_id = auth.uid());

-- Provider + Customer of booking can view
CREATE POLICY "Booking participants view extra time requests"
  ON public.extra_time_requests FOR SELECT
  USING (
    provider_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
    )
    OR has_role(auth.uid(), 'admin'::app_role)
  );

-- Customer of booking can update (approve/reject)
CREATE POLICY "Customer updates extra time requests"
  ON public.extra_time_requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
    )
  );

-- 5. Update the existing "Providers view posted bookings" policy to also allow viewing bookings assigned to them
-- (This is already handled by "Customers view own bookings" which includes provider_id = auth.uid())

-- 6. Create storage bucket for job completion photos
INSERT INTO storage.buckets (id, name, public) VALUES ('job-photos', 'job-photos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Providers upload job photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'job-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Job photos publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'job-photos');

-- 7. Enable realtime for both tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.extra_time_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
