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

    const { action } = await req.json();

    if (action === "get-config") {
      // Return publishable key for frontend Stripe initialization
      return new Response(
        JSON.stringify({ publishableKey: Deno.env.get("STRIPE_PUBLISHABLE_KEY") }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    if (action === "create-setup-intent") {
      // Create SetupIntent for saving a card
      const setupIntent = await stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ["card"],
        metadata: { user_id: user.id },
      });

      return new Response(
        JSON.stringify({ clientSecret: setupIntent.client_secret }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    if (action === "save-payment-method") {
      const { paymentMethodId, isDefault } = await req.json();
      // This action is called AFTER the SetupIntent succeeds on the frontend.
      // We need to read the payment method from Stripe and save it to our DB.

      const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
      if (!pm.card) throw new Error("Not a card payment method");

      // Attach to customer if not already
      try {
        await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
      } catch {
        // Already attached
      }

      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      // If setting as default, unset others
      if (isDefault) {
        await adminClient.from("payment_cards").update({ is_default: false }).eq("user_id", user.id);
        // Also set as default on Stripe
        await stripe.customers.update(customerId, {
          invoice_settings: { default_payment_method: paymentMethodId },
        });
      }

      // Check if card already exists
      const { data: existing } = await adminClient
        .from("payment_cards")
        .select("id")
        .eq("user_id", user.id)
        .eq("stripe_payment_method_id", paymentMethodId)
        .maybeSingle();

      if (existing) {
        return new Response(
          JSON.stringify({ success: true, cardId: existing.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
        );
      }

      const { data: card, error: insertErr } = await adminClient.from("payment_cards").insert({
        user_id: user.id,
        brand: pm.card.brand || "visa",
        last_four: pm.card.last4,
        exp_month: pm.card.exp_month,
        exp_year: pm.card.exp_year,
        cardholder_name: pm.billing_details?.name || "",
        is_default: isDefault || false,
        stripe_payment_method_id: paymentMethodId,
      }).select("id").single();

      if (insertErr) throw new Error(insertErr.message);

      return new Response(
        JSON.stringify({ success: true, cardId: card?.id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    throw new Error("Invalid action");
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
