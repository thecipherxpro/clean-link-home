
-- Allow providers to read profiles of customers who have posted bookings
CREATE POLICY "Providers view booking customer profiles"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.customer_id = profiles.user_id
    AND b.status = 'posted'
    AND has_role(auth.uid(), 'provider'::app_role)
  )
);
