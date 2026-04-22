CREATE OR REPLACE FUNCTION public.ensure_user_bootstrap(
  _user_id uuid,
  _role public.app_role,
  _first_name text DEFAULT '',
  _last_name text DEFAULT '',
  _phone text DEFAULT NULL,
  _country public.country_code DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, first_name, last_name, phone, country)
  VALUES (_user_id, COALESCE(_first_name, ''), COALESCE(_last_name, ''), _phone, _country)
  ON CONFLICT (user_id) DO UPDATE
  SET
    first_name = COALESCE(NULLIF(public.profiles.first_name, ''), EXCLUDED.first_name),
    last_name = COALESCE(NULLIF(public.profiles.last_name, ''), EXCLUDED.last_name),
    phone = COALESCE(public.profiles.phone, EXCLUDED.phone),
    country = COALESCE(public.profiles.country, EXCLUDED.country);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, _role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF _role = 'provider' THEN
    INSERT INTO public.wallets (user_id)
    VALUES (_user_id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_resumed_schedule_bookings(_schedule_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_schedule public.recurring_schedules%ROWTYPE;
  v_cursor_date date;
  v_end_date date;
  v_inserted_count integer := 0;
  v_days_until_target integer;
BEGIN
  SELECT * INTO v_schedule
  FROM public.recurring_schedules
  WHERE id = _schedule_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Schedule not found';
  END IF;

  IF v_schedule.status <> 'active' THEN
    RETURN 0;
  END IF;

  v_cursor_date := GREATEST(COALESCE(v_schedule.last_generated_date + 1, v_schedule.start_date), CURRENT_DATE);
  v_end_date := LEAST(COALESCE(v_schedule.end_date, CURRENT_DATE + INTERVAL '60 days'), CURRENT_DATE + INTERVAL '60 days');

  IF v_cursor_date > v_end_date THEN
    RETURN 0;
  END IF;

  IF v_schedule.frequency = 'weekly' THEN
    v_days_until_target := (v_schedule.preferred_day - EXTRACT(DOW FROM v_cursor_date)::integer + 7) % 7;
    v_cursor_date := v_cursor_date + v_days_until_target;
  ELSIF v_schedule.frequency = 'biweekly' THEN
    v_days_until_target := (v_schedule.preferred_day - EXTRACT(DOW FROM v_cursor_date)::integer + 7) % 7;
    v_cursor_date := v_cursor_date + v_days_until_target;
  ELSIF v_schedule.frequency = 'monthly' THEN
    v_cursor_date := make_date(EXTRACT(YEAR FROM v_cursor_date)::integer, EXTRACT(MONTH FROM v_cursor_date)::integer, LEAST(GREATEST(v_schedule.preferred_day, 1), 28));
    IF v_cursor_date < CURRENT_DATE THEN
      v_cursor_date := (v_cursor_date + INTERVAL '1 month')::date;
      v_cursor_date := make_date(EXTRACT(YEAR FROM v_cursor_date)::integer, EXTRACT(MONTH FROM v_cursor_date)::integer, LEAST(GREATEST(v_schedule.preferred_day, 1), 28));
    END IF;
  END IF;

  WHILE v_cursor_date <= v_end_date LOOP
    INSERT INTO public.bookings (
      customer_id,
      address_id,
      package_id,
      scheduled_date,
      scheduled_time,
      extras,
      total_price,
      total_time_minutes,
      notes,
      status,
      schedule_id
    )
    SELECT
      v_schedule.customer_id,
      v_schedule.address_id,
      v_schedule.package_id,
      v_cursor_date,
      v_schedule.preferred_time,
      v_schedule.extras,
      v_schedule.total_price_per_visit,
      COALESCE(p.base_time_minutes, 0) + (
        SELECT COALESCE(SUM(COALESCE((extra_item->>'time_minutes')::integer, 20)), 0)
        FROM jsonb_array_elements(COALESCE(v_schedule.extras, '[]'::jsonb)) AS extra_item
      ),
      v_schedule.notes,
      'posted'::public.booking_status,
      v_schedule.id
    FROM public.packages p
    WHERE p.id = v_schedule.package_id
      AND NOT EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.schedule_id = v_schedule.id
          AND b.scheduled_date = v_cursor_date
      );

    IF FOUND THEN
      v_inserted_count := v_inserted_count + 1;
    END IF;

    IF v_schedule.frequency = 'weekly' THEN
      v_cursor_date := v_cursor_date + INTERVAL '7 days';
    ELSIF v_schedule.frequency = 'biweekly' THEN
      v_cursor_date := v_cursor_date + INTERVAL '14 days';
    ELSE
      v_cursor_date := (v_cursor_date + INTERVAL '1 month')::date;
      v_cursor_date := make_date(EXTRACT(YEAR FROM v_cursor_date)::integer, EXTRACT(MONTH FROM v_cursor_date)::integer, LEAST(GREATEST(v_schedule.preferred_day, 1), 28));
    END IF;
  END LOOP;

  UPDATE public.recurring_schedules
  SET last_generated_date = GREATEST(COALESCE(last_generated_date, start_date), v_end_date),
      updated_at = now()
  WHERE id = _schedule_id;

  RETURN v_inserted_count;
END;
$$;

DROP POLICY IF EXISTS "System inserts roles" ON public.user_roles;
CREATE POLICY "Only admins manage role inserts"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "System inserts notifications" ON public.notifications;

DROP POLICY IF EXISTS "Booking participants update" ON public.bookings;
CREATE POLICY "Admins manage booking updates directly"
ON public.bookings
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Booking participants view extra time requests" ON public.extra_time_requests;
CREATE POLICY "Booking participants view extra time requests"
ON public.extra_time_requests
FOR SELECT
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
);

DROP POLICY IF EXISTS "Customer updates extra time requests" ON public.extra_time_requests;
CREATE POLICY "Customers update their booking extra time requests"
ON public.extra_time_requests
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.id = extra_time_requests.booking_id
      AND b.customer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Providers insert extra time requests" ON public.extra_time_requests;
CREATE POLICY "Providers insert extra time requests"
ON public.extra_time_requests
FOR INSERT
TO authenticated
WITH CHECK (provider_id = auth.uid());

DROP TRIGGER IF EXISTS trg_bookings_credit_provider_on_completion ON public.bookings;
CREATE TRIGGER trg_bookings_credit_provider_on_completion
AFTER UPDATE OF status ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.credit_provider_on_completion();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_addresses_updated_at ON public.addresses;
CREATE TRIGGER trg_addresses_updated_at
BEFORE UPDATE ON public.addresses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
BEFORE UPDATE ON public.job_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_packages_updated_at ON public.packages;
CREATE TRIGGER trg_packages_updated_at
BEFORE UPDATE ON public.packages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_provider_payout_info_updated_at ON public.provider_payout_info;
CREATE TRIGGER trg_provider_payout_info_updated_at
BEFORE UPDATE ON public.provider_payout_info
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_recurring_schedules_updated_at ON public.recurring_schedules;
CREATE TRIGGER trg_recurring_schedules_updated_at
BEFORE UPDATE ON public.recurring_schedules
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_wallets_updated_at ON public.wallets;
CREATE TRIGGER trg_wallets_updated_at
BEFORE UPDATE ON public.wallets
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();