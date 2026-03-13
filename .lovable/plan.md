

# Rating & Review System + Reusable Provider Profile Card

## Overview

Build a complete rating and review system where customers rate providers after job completion, reviews display on provider profiles, and a reusable `ProviderProfileCard` component is used across the app (applicant lists, booking details, job cards).

## Database

**New `reviews` table:**
- `id` (uuid, PK)
- `booking_id` (uuid, unique, not null) — one review per booking
- `customer_id` (uuid, not null)
- `provider_id` (uuid, not null)
- `rating` (smallint, 1-5, not null)
- `comment` (text, nullable)
- `created_at` (timestamptz, default now())

**RLS policies:**
- SELECT: provider can see own reviews, customer can see own reviews, admin sees all
- INSERT: customer can insert where `customer_id = auth.uid()`
- No UPDATE/DELETE (immutable reviews)

**Enable realtime** on `reviews` for live updates.

**Database function** `get_provider_rating(provider_uuid)` — returns `{ avg_rating, review_count }` using `SECURITY DEFINER` so it's callable without RLS issues. This avoids N+1 queries when rendering provider cards.

## New Components

### 1. `src/components/ProviderProfileCard.tsx` (Reusable Global Card)

```text
┌──────────────────────────────────────┐
│ [Avatar]  Full Name                  │
│           ⭐ 4.8 (23 reviews)        │
│           [Provider] chip/badge      │
└──────────────────────────────────────┘
```

Props: `providerId`, `firstName`, `lastName`, `avatarUrl`, `rating?`, `reviewCount?`, `size?: 'sm' | 'md'`, `className?`

- Avatar is clickable → navigates to `/provider-profile/:providerId`
- Shows `Provider` badge (localized)
- Shows star rating + review count (or "New" if no reviews)
- Fetches rating via hook if not passed as props

### 2. `src/hooks/use-provider-rating.ts`

Custom hook that calls `supabase.rpc('get_provider_rating', { _provider_id })` and caches the result. Returns `{ avgRating, reviewCount, loading }`.

### 3. `src/components/ReviewSheet.tsx`

MobileSheet for submitting a review after job completion:
- 5-star interactive rating (tap to select)
- Optional comment textarea
- Submit button
- Triggered from `BookingDetailSheet` when booking status is `completed` and no review exists yet

### 4. `src/components/ReviewList.tsx`

Displays reviews on the provider public profile:
- Customer first name + avatar + star rating + date
- Comment text
- Scrollable list

## Integration Points

### Where `ProviderProfileCard` replaces inline code:
1. **BookingDetailSheet** applicant cards (lines 517-586) — replace inline avatar+name with `ProviderProfileCard`
2. **CustomerBookings** applicant rows — replace inline provider rendering
3. **CustomerPostedJobs** applicant cards — same replacement
4. **ProviderPublicProfile** hero section — use card at top

### Review submission trigger:
- In `BookingDetailSheet`, when `status === 'completed'` and `role === 'customer'`, show a "Rate Provider" button that opens `ReviewSheet`
- Query `reviews` table to check if already reviewed; if so, show the existing review inline instead

### Provider profile pages:
- **ProviderPublicProfile**: Add rating summary stat card in the grid + `ReviewList` section below bio
- **ProviderProfile** (own profile): Show own average rating in the stats grid

## Technical Details

**Migration SQL:**
```sql
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE,
  customer_id uuid NOT NULL,
  provider_id uuid NOT NULL,
  rating smallint NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rating_range CHECK (rating >= 1 AND rating <= 5)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- RLS
CREATE POLICY "Providers view own reviews" ON public.reviews
  FOR SELECT TO authenticated
  USING (provider_id = auth.uid() OR customer_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Customers insert reviews" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (customer_id = auth.uid() AND EXISTS (
    SELECT 1 FROM bookings WHERE id = reviews.booking_id
    AND customer_id = auth.uid() AND status = 'completed'
  ));

-- Aggregate function
CREATE OR REPLACE FUNCTION public.get_provider_rating(_provider_id uuid)
RETURNS TABLE(avg_rating numeric, review_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0), COUNT(*)
  FROM public.reviews WHERE provider_id = _provider_id;
$$;

-- Public read for provider ratings (anyone can see)
CREATE POLICY "Anyone can view provider reviews" ON public.reviews
  FOR SELECT USING (true);
```

**Star rating component:** Interactive 5-star row using filled/empty star icons from lucide (`Star`). Tap to set rating. Display-only mode for showing existing ratings.

**Files to create:**
- `src/components/ProviderProfileCard.tsx`
- `src/components/ReviewSheet.tsx`
- `src/components/ReviewList.tsx`
- `src/components/StarRating.tsx`
- `src/hooks/use-provider-rating.ts`

**Files to modify:**
- `src/components/BookingDetailSheet.tsx` — add review button + use ProviderProfileCard
- `src/pages/provider/ProviderPublicProfile.tsx` — add rating stats + ReviewList
- `src/pages/provider/ProviderProfile.tsx` — add own rating stat
- `src/pages/customer/CustomerBookings.tsx` — use ProviderProfileCard in applicant rendering
- `src/i18n/translations.ts` — add review-related strings

