

## Plan: Public Profile Screens with Badge System

### Overview
Build a unified public profile system for both Customers and Providers, with a reusable badge/chip component that awards achievements based on account age, booking count, ratings, and verification status.

---

### 1. Database: Customer Rating Function

Create a new DB function `get_customer_rating` (mirroring `get_provider_rating`) so providers can rate customers and we can display customer ratings.

**Migration SQL:**
- Add a `customer_reviews` table: `id`, `booking_id`, `provider_id`, `customer_id`, `rating (smallint)`, `comment (text)`, `created_at`
- RLS: providers insert (only for their completed bookings), everyone can read
- Create `get_customer_rating(_customer_id uuid)` security definer function
- Add RLS policy so providers can view customer profiles (already exists via "Providers viewable by authenticated" — but we need a customer equivalent; we'll use the existing "Providers view booking customer profiles" policy which covers it)

---

### 2. Reusable `ProfileBadge` Component

**File:** `src/components/ProfileBadge.tsx`

A small chip component that renders an icon + text label. Props: `icon`, `label`, `colorClass`.

**Badge logic helper** (`src/lib/profile-badges.ts`):
- Takes `role`, `createdAt`, `bookingCount`, `avgRating`, `isVerified`, `cancellations`
- Returns array of badge definitions:

| Role | Condition | Icon | Label |
|------|-----------|------|-------|
| Customer | Account < 20 days | Sparkles | New Customer |
| Customer | 10+ bookings | Trophy | The Big Booker |
| Customer | Rating 5/5 | Star | Perfect Rating |
| Provider | Account < 20 days | Sparkles | New |
| Provider | ID verified | ShieldCheck | Verified |
| Provider | Rating 5/5 | Flame | Book Me Now |

---

### 3. Unified `PublicProfile` Screen

**File:** `src/pages/shared/PublicProfile.tsx`

**Route:** `/profile/:userId` (replaces `/provider-profile/:userId`)

Fetches the user's profile, role, booking stats, rating, and account creation date in one query set.

**Header section (shared):**
- Back button + Share button (Web Share API / copy link)
- Avatar (large, with camera upload if viewing own profile)
- Name
- Badge chips row
- Star rating + review count
- Role badge ("Provider" / "Customer")

**Tabbed content using `StickyTabBar` + `SwipeableTabContent`:**

**Provider tabs:**
1. **Reviews** — `ReviewList` component (already exists)
2. **Info** — Bio, Gender, Language, Experience, Pet-friendly, Cleaning type, Commute mode, Stats card (bookings, cancellations, acceptance rate, member since)

**Customer tabs:**
1. **Reviews** — New `CustomerReviewList` showing reviews left by providers
2. **Stats** — Bookings count, cancellations, member since

---

### 4. `CustomerReviewList` Component

**File:** `src/components/CustomerReviewList.tsx`

Same pattern as `ReviewList` but queries `customer_reviews` table and shows provider names. Uses `variant="customer"` green stars.

---

### 5. Hook: `useCustomerRating`

**File:** `src/hooks/use-customer-rating.ts`

Mirrors `useProviderRating`, calls `get_customer_rating` RPC.

---

### 6. Route + Navigation Updates

**`App.tsx`:**
- Add route `/profile/:userId` → `PublicProfile`
- Keep `/provider-profile/:userId` as redirect to `/profile/:userId` for backwards compat

**Update references** in `ProviderProfileCard`, `BookingDetailSheet`, etc. to link to `/profile/:userId` instead of `/provider-profile/:userId`.

---

### 7. Stats Queries

For the Info/Stats tab, fetch via Supabase:
- Total bookings: `bookings` count where `customer_id` or `provider_id` = userId
- Cancellations: `bookings` count where status = `'cancelled'`
- Acceptance rate (provider): `job_applications` accepted / total
- Member since: `profiles.created_at`

---

### Files to Create/Edit

| Action | File |
|--------|------|
| Create | `src/components/ProfileBadge.tsx` |
| Create | `src/lib/profile-badges.ts` |
| Create | `src/pages/shared/PublicProfile.tsx` |
| Create | `src/components/CustomerReviewList.tsx` |
| Create | `src/hooks/use-customer-rating.ts` |
| Edit | `src/App.tsx` (new route) |
| Edit | `src/components/ProviderProfileCard.tsx` (update link) |
| Migration | `customer_reviews` table + `get_customer_rating` function |

