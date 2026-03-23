

## Plan: Fix Customer Section in Provider Job Detail to Match Screenshot

### What's Wrong
The Customer section in `ProviderJobDetail.tsx` currently:
1. Shows "New customer" text when there are no ratings instead of showing 5 outlined green stars
2. Uses a generic checkmark overlay on the avatar instead of matching the screenshot's clean design
3. Uses an emoji "🏠" for the Big Booker badge instead of a proper icon (`CalendarCheck2` per the badge system)
4. Missing: when no ratings, should still show all 5 outline stars (green) + "0 bookings" text

### Screenshot Design to Match
- Dark avatar circle with initials, small green calendar icon overlay at bottom-left
- Name in bold
- 5 green stars (filled based on rating, outlined when empty) + "4.8 avg · 14 bookings" text
- Green "Big Booker" badge with calendar icon (only when qualifying)
- Chevron right arrow
- Card has subtle rounded border

### Changes

**`src/pages/provider/ProviderJobDetail.tsx`** (lines 257-301, Customer section):
- Always show `StarRating` with `variant="customer"` — even when `count === 0`, show 5 outlined green stars with "0 bookings"
- Replace the checkmark overlay with a small emerald calendar icon badge (matching screenshot's bottom-left overlay)
- Replace emoji "🏠" in Big Booker badge with `CalendarCheck2` icon from lucide-react
- Add `CalendarCheck2` to the imports

**No other files need changes** — the `StarRating` component already handles 0 ratings correctly (shows all empty/outlined stars with the customer variant's emerald color).

