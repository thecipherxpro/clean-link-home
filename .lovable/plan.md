

## Plan: Fix Booking Flows, UX, Book Again & Refactor CustomerBookings

### Phase 1: Critical Bug Fixes

**1a. Fix chat navigation in BookingDetail.tsx (line ~157)**
- Change `navigate('/customer/chat')` → `navigate(`/customer/chat?booking=${booking.id}`)`
- Same fix for provider chat link

**1b. Add provider ratings to BookingDetailSheet applicant cards (lines 540-610)**
- Fetch `get_provider_rating` RPC for each applicant (same pattern as CustomerBookings/CustomerPostedJobs)
- Display `StarRating` component with `variant="provider"` next to experience info

**1c. Add cancel button for posted/accepted bookings in BookingDetail.tsx**
- For `posted`/`applied`: simple cancel with status update
- For `accepted`: cancel + refund using `RefundSheet` (already exists as component)

**1d. Fix Schedules tab double padding**
- Line 789: `<div className="px-5">` is nested inside `SwipeableTabContent className="px-5"` — remove inner px-5

### Phase 2: UX Improvements

**2a. Add provider avatar/name to SmartBookingCard (upcoming/history)**
- Extend `BookingWithRelations` type in `booking-types.ts` to optionally include provider profile data
- In `useCustomerBookings` hook OR at render time, fetch provider profiles for accepted/completed bookings
- Display small avatar + first name on the card

**2b. Add review indicator to history cards**
- After fetching history bookings, batch-check which have reviews in `reviews` table
- Show a green checkmark badge "Reviewed" or a "Rate" CTA on unreviewed completed bookings

**2c. Unify statusConfig**
- `BookingDetailSheet.tsx` has its own duplicate `statusConfig` (lines 112-122) with `label_en`/`label_pt` — merge into the shared `booking-types.ts` version by adding label fields there
- Remove local duplicate from BookingDetailSheet

### Phase 3: Book Again Feature

**3a. Add "Book Again" button to history view**
- In `SmartBookingCard` for `completed` bookings: add a small "Book Again" button
- In `BookingDetail.tsx` completed state: add prominent "Book Again" button

**3b. Book Again logic**
- Navigate to `/customer/book` with query params: `?packageId={id}&addressId={id}&extras={json}`
- In `CustomerBook.tsx`, read these params to pre-fill the booking form steps
- Pre-select the package, address, and extras — user just picks a new date/time

### Phase 4: Refactor CustomerBookings.tsx

Extract from the 1181-line file into focused components:

| New File | Content |
|----------|---------|
| `src/components/booking/ActiveBookingCard.tsx` | `ActiveBookingCard` component (lines 1036-1084) |
| `src/components/booking/SmartBookingCard.tsx` | `SmartBookingCard` component (lines 1087-1143) + provider info + review indicator |
| `src/components/booking/PostedBookingSection.tsx` | All posted tab logic: recurring groups, one-off cards, applicant lists (lines 522-738) |
| `src/components/booking/SchedulesSection.tsx` | Schedules tab + schedule detail sheet (lines 788-985) |
| `src/components/booking/BookingEmptyState.tsx` | Reusable `EmptyState` + `LoadingSkeleton` (lines 1145-1179) |

`CustomerBookings.tsx` becomes a thin orchestrator (~200 lines): tab bar, data hooks, and renders section components.

### Technical Details

**Provider info on cards (Phase 2a):**
- Modify `useCustomerBookings` hook to join provider profile: `profiles!bookings_provider_id_fkey(first_name, last_name, avatar_url)` — but since there's no FK, fetch separately
- After bookings load, collect unique `provider_id`s from accepted/completed bookings, batch fetch from `profiles`, pass as a `providerMap` prop to cards

**Review indicators (Phase 2b):**
- After history bookings load, fetch `reviews` table: `select booking_id from reviews where booking_id in (...)` 
- Pass `reviewedBookingIds: Set<string>` to SmartBookingCard

**Book Again (Phase 3b):**
- Read query params in `CustomerBook.tsx` using `useSearchParams`
- If `packageId` present, auto-advance past package selection step
- Pre-fill address and extras from params

**Refactor approach (Phase 4):**
- Move sub-components one at a time, maintaining exact same props/behavior
- Keep shared state (applicants map, expanded ID) in parent, pass via props
- Extract hooks where possible (e.g., `useApplicants` for fetch + state)

### Files Modified/Created

| File | Action |
|------|--------|
| `src/lib/booking-types.ts` | Add `label_en`/`label_pt` to statusConfig, add provider profile to type |
| `src/pages/BookingDetail.tsx` | Fix chat nav, add cancel, add Book Again button |
| `src/components/BookingDetailSheet.tsx` | Add provider ratings to applicants, remove duplicate statusConfig, use shared |
| `src/components/booking/ActiveBookingCard.tsx` | New — extracted |
| `src/components/booking/SmartBookingCard.tsx` | New — extracted + provider info + review badge |
| `src/components/booking/PostedBookingSection.tsx` | New — extracted |
| `src/components/booking/SchedulesSection.tsx` | New — extracted |
| `src/components/booking/BookingEmptyState.tsx` | New — extracted |
| `src/pages/customer/CustomerBookings.tsx` | Refactored to ~200 lines, imports extracted components |
| `src/pages/customer/CustomerBook.tsx` | Read "book again" query params to pre-fill |

