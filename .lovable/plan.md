

## Plan: Fix 10 Critical Booking Flow Issues

### Issues Identified

1. **Payment Bypass in CustomerPostedJobs** — Accepts providers directly without triggering Stripe payment flow (lines 107-152). CustomerBookings uses `useAcceptApplication` + `PaymentConfirmSheet` correctly, but CustomerPostedJobs does raw DB updates.

2. **Hardcoded Provider Rating in CustomerActiveJob** — Line 341: `★ 4.5 (10 reviews)` is hardcoded instead of fetching real data via `useProviderRating`.

3. **Chat Link Goes to General Chat** — Line 347: `navigate('/customer/chat')` instead of navigating to the specific booking chat `/customer/chat?booking=${bookingId}`.

4. **Raw Date Display** — Line 429 in CustomerActiveJob: `{booking.scheduled_date}` shows raw ISO `2026-03-25` instead of formatted date. Same issue in ProviderActiveJob line 460.

5. **No "Complete Early" Button for Providers** — ProviderActiveJob line 183-184: `getNextAction()` returns `null` for `job_started` status. Provider must wait for timer to hit zero before they can upload photo and complete.

6. **No Cancel Booking Option for Customers** — CustomerActiveJob has no way for customers to cancel a booking that is in `accepted` status (before provider starts).

7. **No ReviewSheet Trigger After Completion** — CustomerActiveJob shows a "Service Completed!" banner but never opens `ReviewSheet` for the customer to rate the provider.

8. **No Provider Rating on Applicant Cards** — Both CustomerPostedJobs and CustomerBookings show applicant cards without provider star ratings, making it hard for customers to decide.

9. **Duplicate Accept Logic** — CustomerPostedJobs has its own accept logic (lines 107-152) that diverges from the shared `useAcceptApplication` hook used in CustomerBookings. This creates inconsistency.

10. **Missing Receipt/Price on Completed Bookings** — CustomerActiveJob has a receipt button but no price summary visible in the completed state.

### Implementation Plan

| # | Fix | Files |
|---|-----|-------|
| 1+9 | Refactor CustomerPostedJobs to use `useAcceptApplication` + `PaymentConfirmSheet` (removes duplicate logic, adds payment) | `src/pages/customer/CustomerPostedJobs.tsx` |
| 2 | Replace hardcoded `★ 4.5` with `useProviderRating` hook | `src/pages/customer/CustomerActiveJob.tsx` |
| 3 | Fix chat navigation to include booking ID | `src/pages/customer/CustomerActiveJob.tsx` |
| 4 | Format dates with `format(parseISO(...))` | `src/pages/customer/CustomerActiveJob.tsx`, `src/pages/provider/ProviderActiveJob.tsx` |
| 5 | Add "Complete Job" button visible during `job_started` status (alongside timer) | `src/pages/provider/ProviderActiveJob.tsx` |
| 6 | Add "Cancel Booking" button for `accepted` status with confirmation sheet | `src/pages/customer/CustomerActiveJob.tsx` |
| 7 | Auto-open `ReviewSheet` when status transitions to `completed`, plus a "Rate Provider" button | `src/pages/customer/CustomerActiveJob.tsx` |
| 8 | Fetch and display provider ratings on applicant cards using `get_provider_rating` RPC | `src/pages/customer/CustomerPostedJobs.tsx`, `src/pages/customer/CustomerBookings.tsx` |
| 10 | Add price summary to completed state in CustomerActiveJob | `src/pages/customer/CustomerActiveJob.tsx` |

### Technical Details

**Fix 1+9 (Payment bypass + unify logic):**
- Import `useAcceptApplication` and `PaymentConfirmSheet` into CustomerPostedJobs
- Replace `handleAccept` with the hook's `startAcceptFlow` → `PaymentConfirmSheet` → `handlePaymentConfirmed` pattern (matching CustomerBookings)
- Remove the raw `supabase.from('job_applications').update` accept logic

**Fix 2 (Real ratings):**
- Import `useProviderRating` hook
- Call it with `booking.provider_id`
- Replace `★ 4.5 (10 reviews)` with `StarRating` component using real `avgRating` and `reviewCount`

**Fix 3 (Chat routing):**
- Change `navigate('/customer/chat')` to `navigate(`/customer/chat?booking=${booking.id}`)`

**Fix 4 (Date formatting):**
- Replace `{booking.scheduled_date}` with `{format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy', { locale })}`

**Fix 5 (Early completion):**
- In `getNextAction()`, add case for `job_started` that returns a "Complete Job" button opening the photo upload sheet directly
- Keep timer running but allow early completion

**Fix 6 (Cancel booking):**
- Add cancel button (visible only for `accepted` status)
- Use `MobileAlertSheet` for confirmation
- On confirm: update booking status to `cancelled`, reject any applications, trigger refund if paid

**Fix 7 (Review prompt):**
- Import `ReviewSheet`
- Add state `reviewSheetOpen`
- When realtime subscription detects status change to `completed`, auto-open ReviewSheet
- Also add "Rate Provider" button in completed state

**Fix 8 (Provider ratings on applicant cards):**
- After fetching applicant profiles, batch-fetch ratings via `get_provider_rating` RPC for each provider
- Display `StarRating` component (variant="provider") next to experience info

**Fix 10 (Price in completed state):**
- Show total price and package info in the completed banner section

### Design Notes
- All new buttons follow existing rounded-xl, font-bold Uber-style patterns
- Cancel button uses `variant="destructive"` with `outline` style
- "Complete Job" button uses primary color with Camera icon
- StarRating uses `variant="provider"` (purple) on applicant cards
- All responsive — already mobile-first at 384px viewport
- Bilingual EN/PT labels for all new UI elements

