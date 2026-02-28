CREATE POLICY "Providers view booking addresses"
  ON public.addresses
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.address_id = addresses.id
      AND (
        b.provider_id = auth.uid()
        OR (b.status = 'posted'::booking_status AND has_role(auth.uid(), 'provider'::app_role))
      )
    )
  );