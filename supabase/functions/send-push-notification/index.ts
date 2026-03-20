import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildPushPayload,
} from "https://esm.sh/@block65/webcrypto-web-push@1.0.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Optionally verify caller
    const authHeader = req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const anonClient = createClient(
        supabaseUrl,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const {
        data: { user },
        error,
      } = await anonClient.auth.getUser();
      if (error || !user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const { user_id, title, body, data: notifData = {} } = await req.json();

    if (!user_id || !title || !body) {
      return new Response(
        JSON.stringify({ error: "user_id, title, and body are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 1. Insert in-app notification
    const { error: insertError } = await supabase
      .from("notifications")
      .insert({
        user_id,
        title,
        body,
        type: notifData?.type || "general",
        data: notifData,
      });

    if (insertError) {
      console.error("Failed to insert notification:", insertError);
    }

    // 2. Send push notifications using proper Web Push protocol
    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", user_id);

    let pushSent = 0;
    const failedEndpoints: string[] = [];

    if (subscriptions && subscriptions.length > 0 && vapidPublicKey && vapidPrivateKey) {
      const payloadData = JSON.stringify({
        title,
        body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-72.png",
        data: notifData,
        tag: notifData?.type ? `clinlix-${notifData.type}-${Date.now()}` : undefined,
      });

      for (const sub of subscriptions) {
        try {
          // Build the subscription object in the format the library expects
          const pushSubscription = {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          };

          // Build the encrypted payload with VAPID authentication
          const payload = await buildPushPayload(
            {
              data: payloadData,
              options: {},
              urgency: "normal",
              sub: "mailto:info@clinlix.com",
              ttl: 86400,
            },
            pushSubscription,
            { publicKey: vapidPublicKey, privateKey: vapidPrivateKey }
          );

          // Send the push message to the push service
          const response = await fetch(sub.endpoint, payload);

          if (response.ok || response.status === 201) {
            pushSent++;
          } else if (response.status === 404 || response.status === 410) {
            // Subscription expired or invalid — clean up
            failedEndpoints.push(sub.endpoint);
            console.log(`Removing expired subscription: ${sub.endpoint.slice(0, 60)}...`);
          } else {
            console.error(
              `Push failed for ${sub.endpoint.slice(0, 60)}... status=${response.status}`,
              await response.text()
            );
          }
        } catch (err) {
          console.error("Push delivery error:", err);
        }
      }

      // Clean up expired subscriptions
      if (failedEndpoints.length > 0) {
        await supabase
          .from("push_subscriptions")
          .delete()
          .in("endpoint", failedEndpoints);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        in_app: !insertError,
        push_sent: pushSent,
        expired_removed: failedEndpoints.length,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
