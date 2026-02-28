

# Fix: Enable Providers to See Full Address + Map in Job & Booking Details

## Problem
Both the **JobDetailSheet** and **BookingDetailSheet** already have the map component and full address UI built in. However, providers see **no address data** because the `addresses` table has an RLS policy that only allows users to view **their own** addresses (`user_id = auth.uid()`). When a provider queries bookings with a join on `addresses`, Supabase returns `null` for the address — so the map and address section never render.

## Solution
Add a new RLS SELECT policy on the `addresses` table that allows providers to view addresses linked to bookings they can access (posted jobs they can apply to, and bookings assigned to them).

## Implementation

### 1. Database Migration -- New RLS Policy on `addresses`

Create a migration that adds a policy:

```sql
CREATE POLICY "Providers view booking addresses"
  ON public.addresses
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.address_id = addresses.id
      AND (
        -- Provider is assigned to the booking
        b.provider_id = auth.uid()
        -- Or the booking is posted (job market) and user is a provider
        OR (b.status = 'posted'::booking_status AND has_role(auth.uid(), 'provider'::app_role))
      )
    )
  );
```

This allows providers to see addresses for:
- **Job Market (posted jobs)**: Any provider can see the address of posted bookings
- **Accepted/Active/Past bookings**: The assigned provider can see the address

### 2. No Frontend Changes Needed

Both `JobDetailSheet` and `BookingDetailSheet` already contain:
- The `AddressMap` component (Google Maps embed with marker)
- Full address display (street, city, postal code, state/province, country)
- Property details (type, bedrooms, pets)
- On-site contact info
- Instructions (locked/unlocked based on acceptance status)

Once the RLS policy is added, the existing Supabase joins in `ProviderJobs.tsx` and `ProviderBookings.tsx` will return the address data, and the UI will render automatically.

---

**Summary**: This is a single database migration fix. The frontend code is already complete -- the map and address sections just aren't rendering because the data is blocked by RLS.
