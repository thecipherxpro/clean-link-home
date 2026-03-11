import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) throw new Error("Not authenticated");

    const body = await req.json();

    // Handle status update after 3DS confirmation
    if (body.action === "update-status") {
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );
      await adminClient.from("customer_transactions")
        .update({ status: body.status })
        .eq("stripe_charge_id", body.paymentIntentId)
        .eq("customer_id", user.id);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    const { bookingId, paymentCardId, amount } = body;
    if (!bookingId || !amount) throw new Error("Missing bookingId or amount");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Find or create Stripe customer
    const customers = await stripe.customers.list({ email: user.email!, limit: 1 });
    let customerId: string;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    } else {
      const customer = await stripe.customers.create({ email: user.email! });
      customerId = customer.id;
    }

    // Look up stripe_payment_method_id from our DB
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    let paymentMethodId: string | undefined;
    if (paymentCardId) {
      const { data: card } = await adminClient
        .from("payment_cards")
        .select("stripe_payment_method_id")
        .eq("id", paymentCardId)
        .eq("user_id", user.id)
        .single();
      if (card?.stripe_payment_method_id) {
        paymentMethodId = card.stripe_payment_method_id;
      }
    }

    // Create PaymentIntent
    const amountInCents = Math.round(amount * 100);
    const intentParams: Stripe.PaymentIntentCreateParams = {
      amount: amountInCents,
      currency: "eur",
      customer: customerId,
      metadata: {
        booking_id: bookingId,
        user_id: user.id,
        payment_card_id: paymentCardId || "",
      },
      automatic_payment_methods: { enabled: true },
    };

    // If we have a saved payment method, try to confirm immediately (off-session)
    if (paymentMethodId) {
      intentParams.payment_method = paymentMethodId;
      intentParams.confirm = true;
      intentParams.off_session = true;
      // Return URL for 3DS redirects
      intentParams.return_url = `${req.headers.get("origin") || "https://clean-link-home.lovable.app"}/customer/bookings`;
    }

    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.create(intentParams);
    } catch (stripeErr: any) {
      // If off-session fails due to authentication_required, create without confirm
      if (stripeErr.code === "authentication_required" && paymentMethodId) {
        delete intentParams.confirm;
        delete intentParams.off_session;
        paymentIntent = await stripe.paymentIntents.create(intentParams);
      } else {
        throw stripeErr;
      }
    }

    const txnStatus =
      paymentIntent.status === "succeeded"
        ? "succeeded"
        : paymentIntent.status === "requires_action" || paymentIntent.status === "requires_payment_method" || paymentIntent.status === "requires_confirmation"
        ? "pending"
        : "failed";

    await adminClient.from("customer_transactions").insert({
      customer_id: user.id,
      booking_id: bookingId,
      payment_card_id: paymentCardId || null,
      amount,
      status: txnStatus,
      stripe_charge_id: paymentIntent.id,
      description: "Booking payment",
    });

    return new Response(
      JSON.stringify({
        status: txnStatus,
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
