import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const DEMO_PASSWORD = "demo1234";

const DEMO_ACCOUNTS = [
  {
    email: "demo-admin@clinlix.com",
    role: "admin",
    first_name: "Admin",
    last_name: "Demo",
    phone: "+351900000001",
    country: "PT",
  },
  {
    email: "demo-customer@clinlix.com",
    role: "customer",
    first_name: "Maria",
    last_name: "Santos",
    phone: "+351900000002",
    country: "PT",
  },
  {
    email: "demo-provider@clinlix.com",
    role: "provider",
    first_name: "João",
    last_name: "Silva",
    phone: "+351900000003",
    country: "PT",
  },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const createdUsers: Record<string, string> = {};

    // 1. Create auth users
    for (const acct of DEMO_ACCOUNTS) {
      // Check if already exists
      const { data: existingUsers } = await admin.auth.admin.listUsers();
      const existing = existingUsers?.users?.find((u: any) => u.email === acct.email);

      if (existing) {
        createdUsers[acct.role] = existing.id;
        // Ensure profile exists
        const { data: profileExists } = await admin
          .from("profiles")
          .select("id")
          .eq("user_id", existing.id)
          .maybeSingle();

        if (!profileExists) {
          await admin.from("profiles").insert({
            user_id: existing.id,
            first_name: acct.first_name,
            last_name: acct.last_name,
            phone: acct.phone,
            country: acct.country,
            onboarding_completed: true,
            language: "en",
            bio: `Demo ${acct.role} account for testing.`,
          });
        } else {
          await admin
            .from("profiles")
            .update({ onboarding_completed: true })
            .eq("user_id", existing.id);
        }

        // Ensure role exists
        const { data: roleExists } = await admin
          .from("user_roles")
          .select("id")
          .eq("user_id", existing.id)
          .maybeSingle();

        if (!roleExists) {
          await admin.from("user_roles").insert({
            user_id: existing.id,
            role: acct.role,
          });
        }

        // Ensure wallet for provider
        if (acct.role === "provider") {
          const { data: walletExists } = await admin
            .from("wallets")
            .select("id")
            .eq("user_id", existing.id)
            .maybeSingle();
          if (!walletExists) {
            await admin.from("wallets").insert({ user_id: existing.id, balance: 245.50 });
          }
        }

        continue;
      }

      // Create new user
      const { data: newUser, error: createErr } = await admin.auth.admin.createUser({
        email: acct.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: {
          first_name: acct.first_name,
          last_name: acct.last_name,
          role: acct.role,
          phone: acct.phone,
          country: acct.country,
        },
      });

      if (createErr) {
        console.error(`Failed to create ${acct.email}:`, createErr);
        continue;
      }

      createdUsers[acct.role] = newUser.user.id;

      // Update profile to completed
      await admin
        .from("profiles")
        .update({
          onboarding_completed: true,
          bio: `Demo ${acct.role} account for testing.`,
        })
        .eq("user_id", newUser.user.id);

      // Create wallet for provider with some balance
      if (acct.role === "provider") {
        await admin
          .from("wallets")
          .update({ balance: 245.50 })
          .eq("user_id", newUser.user.id);
      }
    }

    const customerId = createdUsers["customer"];
    const providerId = createdUsers["provider"];

    if (!customerId || !providerId) {
      return new Response(
        JSON.stringify({ success: true, message: "Users created but missing IDs for mock data", createdUsers }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Get or create address for customer
    let addressId: string;
    const { data: existingAddr } = await admin
      .from("addresses")
      .select("id")
      .eq("user_id", customerId)
      .limit(1)
      .maybeSingle();

    if (existingAddr) {
      addressId = existingAddr.id;
    } else {
      const { data: newAddr } = await admin
        .from("addresses")
        .insert({
          user_id: customerId,
          label: "Home",
          street: "Rua Augusta 123",
          city: "Lisboa",
          postal_code: "1100-048",
          country: "PT",
          property_type: "apartment",
          num_bedrooms: 2,
          has_pets: true,
          pet_type: "dog",
          pet_caged: false,
          instructions: "Ring buzzer 3B",
          is_self: true,
        })
        .select("id")
        .single();
      addressId = newAddr!.id;
    }

    // Create second address
    const { data: existingAddr2 } = await admin
      .from("addresses")
      .select("id")
      .eq("user_id", customerId)
      .eq("label", "Office")
      .maybeSingle();

    let address2Id: string;
    if (existingAddr2) {
      address2Id = existingAddr2.id;
    } else {
      const { data: newAddr2 } = await admin
        .from("addresses")
        .insert({
          user_id: customerId,
          label: "Office",
          street: "Av. da Liberdade 45",
          city: "Lisboa",
          postal_code: "1250-096",
          country: "PT",
          property_type: "apartment",
          num_bedrooms: 3,
          has_pets: false,
          is_self: false,
          contact_name: "Ana Costa",
          contact_phone: "+351912345678",
        })
        .select("id")
        .single();
      address2Id = newAddr2!.id;
    }

    // 3. Get packages
    const { data: packages } = await admin
      .from("packages")
      .select("id, package_type, base_price, base_time_minutes")
      .eq("country", "PT")
      .eq("is_active", true)
      .limit(5);

    if (!packages || packages.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "Users created but no packages found for PT", createdUsers }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Check if bookings already exist
    const { count: bookingCount } = await admin
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId);

    if ((bookingCount ?? 0) >= 5) {
      return new Response(
        JSON.stringify({ success: true, message: "Demo data already seeded", createdUsers }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pkg1 = packages[0];
    const pkg2 = packages.length > 1 ? packages[1] : packages[0];
    const pkg3 = packages.length > 2 ? packages[2] : packages[0];

    const today = new Date();
    const fmt = (d: Date) => d.toISOString().split("T")[0];
    const future = (days: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return fmt(d);
    };
    const past = (days: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - days);
      return fmt(d);
    };

    // 5. Create bookings of various statuses
    const bookingsToCreate = [
      // Posted job (open for applications)
      {
        customer_id: customerId,
        address_id: addressId,
        package_id: pkg1.id,
        status: "posted",
        scheduled_date: future(3),
        scheduled_time: "10:00",
        total_time_minutes: pkg1.base_time_minutes,
        total_price: pkg1.base_price,
        notes: "Please bring eco-friendly products",
        extras: JSON.stringify([]),
      },
      // Applied (has provider)
      {
        customer_id: customerId,
        address_id: address2Id,
        package_id: pkg2.id,
        provider_id: providerId,
        status: "applied",
        scheduled_date: future(5),
        scheduled_time: "14:00",
        total_time_minutes: pkg2.base_time_minutes + 20,
        total_price: Number(pkg2.base_price) + 10,
        extras: JSON.stringify([{ name: "Oven cleaning", price: 10, time: 20 }]),
      },
      // Accepted (upcoming)
      {
        customer_id: customerId,
        address_id: addressId,
        package_id: pkg1.id,
        provider_id: providerId,
        status: "accepted",
        scheduled_date: future(2),
        scheduled_time: "09:00",
        total_time_minutes: pkg1.base_time_minutes,
        total_price: pkg1.base_price,
      },
      // In progress
      {
        customer_id: customerId,
        address_id: addressId,
        package_id: pkg2.id,
        provider_id: providerId,
        status: "in_progress",
        scheduled_date: fmt(today),
        scheduled_time: "08:00",
        total_time_minutes: pkg2.base_time_minutes,
        total_price: pkg2.base_price,
        job_started_at: new Date(today.getTime() - 30 * 60000).toISOString(),
      },
      // Completed
      {
        customer_id: customerId,
        address_id: address2Id,
        package_id: pkg1.id,
        provider_id: providerId,
        status: "completed",
        scheduled_date: past(3),
        scheduled_time: "11:00",
        total_time_minutes: pkg1.base_time_minutes,
        total_price: pkg1.base_price,
      },
      // Another completed
      {
        customer_id: customerId,
        address_id: addressId,
        package_id: pkg3.id,
        provider_id: providerId,
        status: "completed",
        scheduled_date: past(7),
        scheduled_time: "15:00",
        total_time_minutes: pkg3.base_time_minutes,
        total_price: pkg3.base_price,
      },
      // Cancelled
      {
        customer_id: customerId,
        address_id: addressId,
        package_id: pkg1.id,
        status: "cancelled",
        scheduled_date: past(1),
        scheduled_time: "16:00",
        total_time_minutes: pkg1.base_time_minutes,
        total_price: pkg1.base_price,
      },
      // On the way (active)
      {
        customer_id: customerId,
        address_id: address2Id,
        package_id: pkg2.id,
        provider_id: providerId,
        status: "on_the_way",
        scheduled_date: fmt(today),
        scheduled_time: "13:00",
        total_time_minutes: pkg2.base_time_minutes,
        total_price: pkg2.base_price,
      },
    ];

    const { data: createdBookings, error: bookErr } = await admin
      .from("bookings")
      .insert(bookingsToCreate)
      .select("id, status");

    if (bookErr) {
      console.error("Booking insert error:", bookErr);
    }

    // 6. Create a recurring schedule
    const { data: existingSched } = await admin
      .from("recurring_schedules")
      .select("id")
      .eq("customer_id", customerId)
      .limit(1)
      .maybeSingle();

    if (!existingSched) {
      const { data: sched } = await admin
        .from("recurring_schedules")
        .insert({
          customer_id: customerId,
          address_id: addressId,
          package_id: pkg1.id,
          frequency: "weekly",
          preferred_day: 1,
          preferred_time: "10:00",
          start_date: past(14),
          total_price_per_visit: pkg1.base_price,
          status: "active",
          preferred_provider_id: providerId,
          preferred_provider_status: "accepted",
        })
        .select("id")
        .single();

      // Create recurring bookings
      if (sched) {
        await admin.from("bookings").insert([
          {
            customer_id: customerId,
            address_id: addressId,
            package_id: pkg1.id,
            provider_id: providerId,
            status: "completed",
            scheduled_date: past(14),
            scheduled_time: "10:00",
            total_time_minutes: pkg1.base_time_minutes,
            total_price: pkg1.base_price,
            schedule_id: sched.id,
          },
          {
            customer_id: customerId,
            address_id: addressId,
            package_id: pkg1.id,
            provider_id: providerId,
            status: "completed",
            scheduled_date: past(7),
            scheduled_time: "10:00",
            total_time_minutes: pkg1.base_time_minutes,
            total_price: pkg1.base_price,
            schedule_id: sched.id,
          },
          {
            customer_id: customerId,
            address_id: addressId,
            package_id: pkg1.id,
            provider_id: providerId,
            status: "accepted",
            scheduled_date: future(0),
            scheduled_time: "10:00",
            total_time_minutes: pkg1.base_time_minutes,
            total_price: pkg1.base_price,
            schedule_id: sched.id,
          },
          {
            customer_id: customerId,
            address_id: addressId,
            package_id: pkg1.id,
            status: "posted",
            scheduled_date: future(7),
            scheduled_time: "10:00",
            total_time_minutes: pkg1.base_time_minutes,
            total_price: pkg1.base_price,
            schedule_id: sched.id,
          },
        ]);
      }
    }

    // 7. Create job applications for the posted booking
    if (createdBookings) {
      const postedBooking = createdBookings.find((b: any) => b.status === "posted");
      if (postedBooking) {
        await admin.from("job_applications").insert({
          booking_id: postedBooking.id,
          provider_id: providerId,
          status: "pending",
          message: "I'm available and experienced with eco products!",
        });
      }
    }

    // 8. Create reviews for completed bookings
    if (createdBookings) {
      const completedBookings = createdBookings.filter((b: any) => b.status === "completed");
      for (let i = 0; i < completedBookings.length; i++) {
        // Provider review (customer rates provider)
        await admin.from("reviews").insert({
          booking_id: completedBookings[i].id,
          customer_id: customerId,
          provider_id: providerId,
          rating: 4 + (i % 2),
          comment: i === 0 ? "Great job, very thorough!" : "Excellent service as always.",
        }).then(() => {}).catch(() => {});

        // Customer review (provider rates customer)
        await admin.from("customer_reviews").insert({
          booking_id: completedBookings[i].id,
          provider_id: providerId,
          customer_id: customerId,
          rating: 5 - (i % 2),
          comment: i === 0 ? "Very friendly and welcoming." : "Clean home, easy to work in.",
        }).then(() => {}).catch(() => {});
      }
    }

    // 9. Create some messages
    if (createdBookings) {
      const acceptedBooking = createdBookings.find((b: any) => b.status === "accepted");
      if (acceptedBooking) {
        await admin.from("messages").insert([
          {
            booking_id: acceptedBooking.id,
            sender_id: customerId,
            content: "Hi! Looking forward to the cleaning session.",
          },
          {
            booking_id: acceptedBooking.id,
            sender_id: providerId,
            content: "Hello! I'll be there on time. Any special requests?",
          },
          {
            booking_id: acceptedBooking.id,
            sender_id: customerId,
            content: "Please focus on the kitchen area. Thanks!",
          },
        ]);
      }
    }

    // 10. Create notifications
    await admin.from("notifications").insert([
      {
        user_id: customerId,
        title: "Booking Confirmed",
        body: "Your cleaning session has been confirmed for tomorrow at 9:00 AM.",
        type: "booking",
      },
      {
        user_id: customerId,
        title: "New Application",
        body: "João Silva applied to your posted cleaning job.",
        type: "application",
      },
      {
        user_id: providerId,
        title: "New Job Available",
        body: "A new cleaning job has been posted in your area.",
        type: "job",
      },
      {
        user_id: providerId,
        title: "Payment Received",
        body: "You received €42.50 for your completed cleaning job.",
        type: "payment",
      },
    ]);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Demo data seeded successfully",
        accounts: DEMO_ACCOUNTS.map((a) => ({
          email: a.email,
          password: DEMO_PASSWORD,
          role: a.role,
        })),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Seed error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
