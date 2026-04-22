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
    // Parse body once
    const body = await req.json();
    const { action } = body;

    // Public action — no auth needed
    if (action === "get-config") {
      return new Response(
        JSON.stringify({ publishableKey: Deno.env.get("STRIPE_PUBLISHABLE_KEY") }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    // All other actions require auth
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Not authenticated");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) throw new Error("Not authenticated");

    // All other actions need Stripe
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

    if (action === "create-setup-intent") {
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

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    if (action === "save-payment-method") {
      const { paymentMethodId, isDefault } = body;

      const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
      if (!pm.card) throw new Error("Not a card payment method");

      // Attach to customer if not already
      try {
        await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
      } catch {
        // Already attached
      }

      if (isDefault) {
        await adminClient.from("payment_cards").update({ is_default: false }).eq("user_id", user.id);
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

    if (action === "set-default-card") {
      const { cardId } = body;
      if (!cardId) throw new Error("Missing cardId");

      const { data: card, error: cardError } = await adminClient
        .from("payment_cards")
        .select("id, stripe_payment_method_id")
        .eq("id", cardId)
        .eq("user_id", user.id)
        .single();

      if (cardError || !card) throw new Error("Card not found");

      await adminClient.from("payment_cards").update({ is_default: false }).eq("user_id", user.id);
      await adminClient.from("payment_cards").update({ is_default: true }).eq("id", cardId).eq("user_id", user.id);

      await stripe.customers.update(customerId, {
        invoice_settings: { default_payment_method: card.stripe_payment_method_id || null },
      });

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
      );
    }

    if (action === "delete-payment-method") {
      const { cardId } = body;
      if (!cardId) throw new Error("Missing cardId");

      const { data: card, error: cardError } = await adminClient
        .from("payment_cards")
        .select("id, is_default, stripe_payment_method_id")
        .eq("id", cardId)
        .eq("user_id", user.id)
        .single();

      if (cardError || !card) throw new Error("Card not found");

      const { data: remainingCards, error: remainingError } = await adminClient
        .from("payment_cards")
        .select("id, stripe_payment_method_id")
        .eq("user_id", user.id)
        .neq("id", cardId)
        .order("created_at", { ascending: false });

      if (remainingError) throw new Error(remainingError.message);

      const nextDefault = remainingCards?.[0] ?? null;

      const { error: deleteError } = await adminClient
        .from("payment_cards")
        .delete()
        .eq("id", cardId)
        .eq("user_id", user.id);

      if (deleteError) throw new Error(deleteError.message);

      if (card.stripe_payment_method_id) {
        try {
          await stripe.paymentMethods.detach(card.stripe_payment_method_id);
        } catch {
          // Ignore if already detached or unavailable
        }
      }

      await adminClient.from("payment_cards").update({ is_default: false }).eq("user_id", user.id);

      if (nextDefault) {
        await adminClient.from("payment_cards").update({ is_default: true }).eq("id", nextDefault.id).eq("user_id", user.id);
      }

      await stripe.customers.update(customerId, {
        invoice_settings: { default_payment_method: nextDefault?.stripe_payment_method_id || null },
      });

      return new Response(
        JSON.stringify({ success: true, fallbackCardId: nextDefault?.id || null }),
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
