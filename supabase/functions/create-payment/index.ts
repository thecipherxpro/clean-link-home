import { serve } from 'https://deno.land/std@0.190.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@18.5.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

type Role = 'admin' | 'customer' | 'provider';

type WorkflowBody = {
  action?: string;
  applicationId?: string;
  bookingId?: string;
  providerId?: string;
  status?: string;
  extra?: Record<string, unknown>;
  completionPhotoUrl?: string;
  requestId?: string;
  minutes?: number;
  approved?: boolean;
  paymentIntentId?: string;
  amount?: number;
  paymentCardId?: string;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const authClient = createClient(supabaseUrl, anonKey);
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Missing authorization header' }, 401);
    }

    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return json({ error: 'Not authenticated' }, 401);
    }

    const body = (await req.json()) as WorkflowBody;
    const action = body.action;

    const fetchRole = async (): Promise<Role | null> => {
      const { data, error } = await adminClient.from('user_roles').select('role').eq('user_id', user.id).limit(1);
      if (error) throw error;
      return (data?.[0]?.role as Role | undefined) ?? null;
    };

    const isAdmin = async () => (await fetchRole()) === 'admin';

    if (action === 'accept-application') {
      if (!body.applicationId || !body.bookingId || !body.providerId) {
        return json({ error: 'Missing acceptance payload' }, 400);
      }

      const { data: booking, error: bookingError } = await adminClient
        .from('bookings')
        .select('id, customer_id, status')
        .eq('id', body.bookingId)
        .single();

      if (bookingError || !booking) return json({ error: 'Booking not found' }, 404);
      if (booking.customer_id !== user.id && !(await isAdmin())) return json({ error: 'Forbidden' }, 403);

      const { error: acceptError } = await adminClient
        .from('job_applications')
        .update({ status: 'accepted' })
        .eq('id', body.applicationId)
        .eq('booking_id', body.bookingId);
      if (acceptError) throw acceptError;

      const { error: bookingUpdateError } = await adminClient
        .from('bookings')
        .update({ provider_id: body.providerId, status: 'accepted' })
        .eq('id', body.bookingId);
      if (bookingUpdateError) throw bookingUpdateError;

      const { error: rejectError } = await adminClient
        .from('job_applications')
        .update({ status: 'rejected' })
        .eq('booking_id', body.bookingId)
        .neq('id', body.applicationId)
        .eq('status', 'pending');
      if (rejectError) throw rejectError;

      return json({ success: true });
    }

    if (action === 'reject-application') {
      if (!body.applicationId) {
        return json({ error: 'Missing rejection payload' }, 400);
      }

      const { data: application, error: applicationError } = await adminClient
        .from('job_applications')
        .select('id, provider_id, booking_id, status')
        .eq('id', body.applicationId)
        .single();

      if (applicationError || !application) return json({ error: 'Application not found' }, 404);

      const { data: booking, error: bookingError } = await adminClient
        .from('bookings')
        .select('id, customer_id, status')
        .eq('id', application.booking_id)
        .single();

      if (bookingError || !booking) return json({ error: 'Booking not found' }, 404);

      const allowed = application.provider_id === user.id || booking.customer_id === user.id || (await isAdmin());
      if (!allowed) return json({ error: 'Forbidden' }, 403);

      if (booking.status !== 'posted' && booking.status !== 'applied' && !(await isAdmin())) {
        return json({ error: 'Application can no longer be rejected' }, 409);
      }

      const { error } = await adminClient
        .from('job_applications')
        .update({ status: 'rejected' })
        .eq('id', body.applicationId);

      if (error) throw error;

      return json({ success: true });
    }

    if (action === 'update-booking-status') {
      if (!body.bookingId || !body.status) return json({ error: 'Missing booking status payload' }, 400);

      const { data: booking, error: bookingError } = await adminClient
        .from('bookings')
        .select('id, provider_id')
        .eq('id', body.bookingId)
        .single();
      if (bookingError || !booking) return json({ error: 'Booking not found' }, 404);
      if (booking.provider_id !== user.id && !(await isAdmin())) return json({ error: 'Forbidden' }, 403);

      const updatePayload = { status: body.status, ...(body.extra ?? {}) };
      const { error } = await adminClient.from('bookings').update(updatePayload).eq('id', body.bookingId);
      if (error) throw error;

      return json({ success: true });
    }

    if (action === 'complete-booking') {
      if (!body.bookingId || !body.completionPhotoUrl) {
        return json({ error: 'Missing completion payload' }, 400);
      }

      const { data: booking, error: bookingError } = await adminClient
        .from('bookings')
        .select('id, provider_id')
        .eq('id', body.bookingId)
        .single();
      if (bookingError || !booking) return json({ error: 'Booking not found' }, 404);
      if (booking.provider_id !== user.id && !(await isAdmin())) return json({ error: 'Forbidden' }, 403);

      const { error } = await adminClient
        .from('bookings')
        .update({ status: 'completed', completion_photo_url: body.completionPhotoUrl })
        .eq('id', body.bookingId);
      if (error) throw error;

      return json({ success: true });
    }

    if (action === 'respond-extra-time') {
      if (!body.requestId || !body.bookingId || typeof body.minutes !== 'number' || typeof body.approved !== 'boolean') {
        return json({ error: 'Missing extra time payload' }, 400);
      }

      const { data: booking, error: bookingError } = await adminClient
        .from('bookings')
        .select('id, customer_id, extra_time_minutes')
        .eq('id', body.bookingId)
        .single();
      if (bookingError || !booking) return json({ error: 'Booking not found' }, 404);
      if (booking.customer_id !== user.id && !(await isAdmin())) return json({ error: 'Forbidden' }, 403);

      const nextStatus = body.approved ? 'approved' : 'rejected';
      const { error: requestError } = await adminClient
        .from('extra_time_requests')
        .update({ status: nextStatus, responded_at: new Date().toISOString() })
        .eq('id', body.requestId)
        .eq('booking_id', body.bookingId);
      if (requestError) throw requestError;

      if (body.approved) {
        const { error: bookingUpdateError } = await adminClient
          .from('bookings')
          .update({ extra_time_minutes: Number(booking.extra_time_minutes ?? 0) + body.minutes })
          .eq('id', body.bookingId);
        if (bookingUpdateError) throw bookingUpdateError;
      }

      return json({ success: true });
    }

    if (action === 'update-status') {
      if (!body.paymentIntentId || !body.status) return json({ error: 'Missing payment status payload' }, 400);

      const { error } = await adminClient
        .from('customer_transactions')
        .update({ status: body.status })
        .eq('stripe_charge_id', body.paymentIntentId)
        .eq('customer_id', user.id);

      if (error) throw error;
      return json({ success: true });
    }

    const { bookingId, paymentCardId, amount } = body;
    if (!bookingId || !amount) throw new Error('Missing bookingId or amount');

    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
      apiVersion: '2025-08-27.basil',
    });

    const customers = await stripe.customers.list({ email: user.email!, limit: 1 });
    const customerId = customers.data.length > 0 ? customers.data[0].id : (await stripe.customers.create({ email: user.email! })).id;

    let paymentMethodId: string | undefined;
    if (paymentCardId) {
      const { data: card } = await adminClient
        .from('payment_cards')
        .select('stripe_payment_method_id')
        .eq('id', paymentCardId)
        .eq('user_id', user.id)
        .single();

      if (card?.stripe_payment_method_id) paymentMethodId = card.stripe_payment_method_id;
    }

    const amountInCents = Math.round(amount * 100);
    const intentParams: Stripe.PaymentIntentCreateParams = {
      amount: amountInCents,
      currency: 'eur',
      customer: customerId,
      metadata: {
        booking_id: bookingId,
        user_id: user.id,
        payment_card_id: paymentCardId || '',
      },
      automatic_payment_methods: { enabled: true },
    };

    if (paymentMethodId) {
      intentParams.payment_method = paymentMethodId;
      intentParams.confirm = true;
      intentParams.off_session = true;
      intentParams.return_url = `${req.headers.get('origin') || 'https://clean-link-home.lovable.app'}/customer/bookings`;
    }

    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.create(intentParams);
    } catch (stripeErr: any) {
      if (stripeErr.code === 'authentication_required' && paymentMethodId) {
        delete intentParams.confirm;
        delete intentParams.off_session;
        paymentIntent = await stripe.paymentIntents.create(intentParams);
      } else {
        throw stripeErr;
      }
    }

    const txnStatus =
      paymentIntent.status === 'succeeded'
        ? 'succeeded'
        : paymentIntent.status === 'requires_action' ||
            paymentIntent.status === 'requires_payment_method' ||
            paymentIntent.status === 'requires_confirmation'
          ? 'pending'
          : 'failed';

    const { error: insertError } = await adminClient.from('customer_transactions').insert({
      customer_id: user.id,
      booking_id: bookingId,
      payment_card_id: paymentCardId || null,
      amount,
      status: txnStatus,
      stripe_charge_id: paymentIntent.id,
      description: 'Booking payment',
    });
    if (insertError) throw insertError;

    return json({
      status: txnStatus,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});
