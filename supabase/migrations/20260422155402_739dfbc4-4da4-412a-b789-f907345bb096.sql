DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_booking_completed_credit_provider ON public.bookings;
CREATE TRIGGER on_booking_completed_credit_provider
AFTER UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.credit_provider_on_completion();

DROP TRIGGER IF EXISTS set_addresses_updated_at ON public.addresses;
CREATE TRIGGER set_addresses_updated_at
BEFORE UPDATE ON public.addresses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_bookings_updated_at ON public.bookings;
CREATE TRIGGER set_bookings_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER set_job_applications_updated_at
BEFORE UPDATE ON public.job_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_packages_updated_at ON public.packages;
CREATE TRIGGER set_packages_updated_at
BEFORE UPDATE ON public.packages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_provider_payout_info_updated_at ON public.provider_payout_info;
CREATE TRIGGER set_provider_payout_info_updated_at
BEFORE UPDATE ON public.provider_payout_info
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_recurring_schedules_updated_at ON public.recurring_schedules;
CREATE TRIGGER set_recurring_schedules_updated_at
BEFORE UPDATE ON public.recurring_schedules
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS set_wallets_updated_at ON public.wallets;
CREATE TRIGGER set_wallets_updated_at
BEFORE UPDATE ON public.wallets
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP POLICY IF EXISTS "Update applications" ON public.job_applications;
CREATE POLICY "Participants update applications safely"
ON public.job_applications
FOR UPDATE
TO authenticated
USING (
  provider_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.bookings
    WHERE bookings.id = job_applications.booking_id
      AND bookings.customer_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  (
    provider_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE bookings.id = job_applications.booking_id
        AND bookings.status IN ('posted', 'applied', 'accepted')
    )
  )
  OR (
    EXISTS (
      SELECT 1
      FROM public.bookings
      WHERE bookings.id = job_applications.booking_id
        AND bookings.customer_id = auth.uid()
    )
  )
  OR public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Customers update their booking extra time requests" ON public.extra_time_requests;
CREATE POLICY "Booking participants update extra time safely"
ON public.extra_time_requests
FOR UPDATE
TO authenticated
USING (
  provider_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  provider_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
  )
  OR public.has_role(auth.uid(), 'admin')
);