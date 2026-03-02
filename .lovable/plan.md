
# Provider Earnings, Platform Fee & Wallet Integration

## Overview
Add a 15% platform fee calculation throughout the provider experience. Providers see their net earnings (85% of booking total) on all receipts, booking details, and job views. The Wallet page becomes the central hub for tracking accumulated earnings.

## Fee Logic (applied everywhere for providers only)
```text
Booking Total:    EUR 50.00
Platform Fee:     EUR  7.50  (15%)
Provider Earns:   EUR 42.50  (85%)
```

## Changes

### 1. Create shared earnings utility (`src/lib/earnings.ts`)
- `PLATFORM_FEE_PERCENT = 0.15`
- `calcPlatformFee(total: number): number` -- returns `total * 0.15`
- `calcProviderEarnings(total: number): number` -- returns `total * 0.85`
- Centralizes the logic so it's consistent across all views

### 2. Update BookingDetail page (provider view only)
- In the **Receipt section** (lines 305-320), add an "Earnings" subsection visible only when `role === 'provider'`:
  - Line item: "Booking total" = full price
  - Line item: "Platform fee (15%)" = `-EUR X.XX` in muted/red text
  - Bold line: "Your earnings" = `EUR X.XX` in emerald/green
- Customer view remains unchanged (they see the full total as before)

### 3. Update ReceiptSheet (provider view)
- Accept a new `isProvider` prop
- After the existing Total section, when `isProvider` is true, add:
  - Separator
  - "Your Earnings" section title
  - Platform fee line item (15%)
  - Bold green "You Earned" total line
- Customer view stays the same

### 4. Update ProviderActiveJob receipt tab
- In the "Receipt" tab of the active job tracker, add the same earnings breakdown:
  - Show base price, extras, subtotal
  - Platform fee (15%)
  - Provider earnings (bold, green)

### 5. Rebuild Provider Wallet page
- **Balance card** -- shows total accumulated earnings (from `wallets.balance`)
- **Stats row** -- 3 cards: "Total Earned" (sum of earning transactions), "Jobs Done" (count of completed bookings), "Avg per Job"
- **Recent Transactions** -- existing list with AM/PM timestamps (fix current `HH:mm` to `h:mm a`)
- **Empty state** -- friendly illustration when no transactions exist
- All calculations are read-only from the existing `wallets` and `transactions` tables (no DB changes needed)

### 6. Update ProviderBookings earnings summary
- The existing "Earned" stat in the 3-column header should use `calcProviderEarnings()` instead of raw `total_price` sums
- Each completed booking card can optionally show the net earning amount

## No Database Changes Required
- The `wallets` and `transactions` tables already exist with the correct schema
- Wallet balance and transaction recording will be handled by backend logic when jobs complete (future scope)
- For now, the UI correctly reads from these tables and applies the 15% fee calculation client-side for display

## Files to Create/Modify
| File | Action |
|------|--------|
| `src/lib/earnings.ts` | Create -- shared fee constants and helpers |
| `src/pages/BookingDetail.tsx` | Modify -- add provider earnings section |
| `src/components/ReceiptSheet.tsx` | Modify -- add provider earnings breakdown |
| `src/pages/provider/ProviderActiveJob.tsx` | Modify -- add earnings to receipt tab |
| `src/pages/provider/ProviderWallet.tsx` | Modify -- rebuild with stats and earnings display |
| `src/pages/provider/ProviderBookings.tsx` | Modify -- use net earnings in summary |

## Bilingual Support
All new labels will have both English and Portuguese translations inline, following the existing `language === 'pt'` pattern used throughout the codebase.
