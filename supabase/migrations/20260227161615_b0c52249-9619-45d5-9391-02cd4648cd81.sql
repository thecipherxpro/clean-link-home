-- Enable realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Allow message read status updates
CREATE POLICY "Update own message read status"
ON public.messages
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM bookings
    WHERE bookings.id = messages.booking_id
    AND (bookings.customer_id = auth.uid() OR bookings.provider_id = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM bookings
    WHERE bookings.id = messages.booking_id
    AND (bookings.customer_id = auth.uid() OR bookings.provider_id = auth.uid())
  )
);
