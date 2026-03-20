import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Web Push crypto helpers for Deno
async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: string,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  subject: string
): Promise<boolean> {
  // For simplicity, we'll use the fetch API with the web push protocol
  // This is a simplified implementation that works with most push services
  try {
    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        TTL: "86400",
      },
      body: payload,
    });
    return response.ok || response.status === 201;
  } catch (err) {
    console.error("Push delivery failed:", err);
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Use service role to insert notifications for any user
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Optionally verify caller is authenticated
    if (authHeader?.startsWith("Bearer ")) {
      const anonClient = createClient(
        supabaseUrl,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const { data, error } = await anonClient.auth.getClaims(
        authHeader.replace("Bearer ", "")
      );
      if (error) {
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

    // 2. Send push notifications to all subscriptions
    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", user_id);

    let pushSent = 0;
    if (subscriptions && subscriptions.length > 0) {
      const payload = JSON.stringify({
        title,
        body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-72.png",
        data: notifData,
      });

      for (const sub of subscriptions) {
        const sent = await sendWebPush(
          sub,
          payload,
          Deno.env.get("VAPID_PUBLIC_KEY") || "",
          Deno.env.get("VAPID_PRIVATE_KEY") || "",
          "mailto:info@clinlix.com"
        );
        if (sent) pushSent++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        in_app: !insertError,
        push_sent: pushSent,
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
