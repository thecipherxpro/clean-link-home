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

    const { bookingId, reason } = await req.json();
    if (!bookingId) throw new Error("Missing bookingId");

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Find the succeeded transaction for this booking
    const { data: txn, error: txnErr } = await adminClient
      .from("customer_transactions")
      .select("*")
      .eq("booking_id", bookingId)
      .eq("customer_id", user.id)
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (txnErr || !txn) throw new Error("No successful payment found for this booking");
    if (!txn.stripe_charge_id) throw new Error("No Stripe charge ID found");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Create refund on Stripe
    const refund = await stripe.refunds.create({
      payment_intent: txn.stripe_charge_id,
      reason: "requested_by_customer",
    });

    // Update original transaction status
    await adminClient
      .from("customer_transactions")
      .update({ status: "refunded" })
      .eq("id", txn.id);

    // Insert refund transaction record
    await adminClient.from("customer_transactions").insert({
      customer_id: user.id,
      booking_id: bookingId,
      payment_card_id: txn.payment_card_id,
      amount: txn.amount,
      status: "refunded",
      stripe_charge_id: refund.id,
      description: reason || "Booking cancelled - refund",
    });

    // Also reverse provider wallet credit if exists
    const { data: booking } = await adminClient
      .from("bookings")
      .select("provider_id, total_price")
      .eq("id", bookingId)
      .single();

    if (booking?.provider_id) {
      const { data: wallet } = await adminClient
        .from("wallets")
        .select("id, balance")
        .eq("user_id", booking.provider_id)
        .single();

      if (wallet) {
        const earningsToReverse = Math.round(Number(booking.total_price) * 0.85 * 100) / 100;
        await adminClient
          .from("wallets")
          .update({ balance: Math.max(0, Number(wallet.balance) - earningsToReverse) })
          .eq("id", wallet.id);

        await adminClient.from("transactions").insert({
          wallet_id: wallet.id,
          booking_id: bookingId,
          amount: earningsToReverse,
          type: "refund",
          description: "Booking refund - earnings reversed",
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, refundId: refund.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
