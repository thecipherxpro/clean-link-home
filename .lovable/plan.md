

## Convert All Dialogs to Bottom Sheets + Add Swipe Navigation

### Overview
Transform the entire app to feel like a native mobile experience by:
1. Replacing all `Dialog` and `AlertDialog` popups with swipeable bottom sheets (using Vaul `Drawer`)
2. Removing all `X` close buttons in favor of drag-to-dismiss
3. Adding horizontal swipe gestures for multi-step/tabbed pages

---

### Part 1: Create a Reusable `MobileSheet` Wrapper Component

Create `src/components/ui/mobile-sheet.tsx` -- a thin wrapper around Vaul's `Drawer` that standardizes the bottom-sheet pattern across the app:
- Always renders from bottom with rounded top corners
- Includes a drag handle bar (no X button)
- Dismisses by swiping down
- Exports `MobileSheet`, `MobileSheetContent`, `MobileSheetHeader`, `MobileSheetTitle`, `MobileSheetDescription`, `MobileSheetFooter`

### Part 2: Create a `MobileAlertSheet` Component

Create `src/components/ui/mobile-alert-sheet.tsx` -- replaces `AlertDialog` usage:
- Renders as a bottom sheet with title, description, and action buttons
- No X button, swipe-down to cancel
- Props: `open`, `onOpenChange`, `title`, `description`, `cancelLabel`, `actionLabel`, `onAction`, `destructive`

### Part 3: Create a `useSwipeNavigation` Hook

Create `src/hooks/use-swipe-navigation.ts`:
- Detects horizontal swipe gestures (left/right) on a container ref
- Returns `onTouchStart`, `onTouchMove`, `onTouchEnd` handlers
- Calls `onSwipeLeft` / `onSwipeRight` callbacks with a configurable threshold (default 50px)
- Ignores swipes on scrollable/interactive elements

### Part 4: Update PortalHeader Bottom Sheet

Update `src/components/PortalHeader.tsx`:
- Replace `Sheet` (Radix-based) with the new `MobileSheet` (Vaul-based)
- Remove the X close button (drag handle replaces it)
- Keep all existing menu items and behavior

### Part 5: Update BookingDetailSheet

Update `src/components/BookingDetailSheet.tsx`:
- Replace `Sheet` with `MobileSheet`
- Remove the manual drag handle div (Vaul provides one)
- Remove the X button from SheetContent

### Part 6: Convert CustomerAddresses Dialogs

Update `src/pages/customer/CustomerAddresses.tsx`:
- Replace the address form `Dialog` with `MobileSheet` (bottom sheet with scrollable form)
- Replace the delete `AlertDialog` with `MobileAlertSheet`
- Remove all Dialog/AlertDialog imports

### Part 7: Convert ProviderJobs Apply Dialog

Update `src/pages/provider/ProviderJobs.tsx`:
- Replace the "Apply for Job" `Dialog` with `MobileSheet`
- No X button, swipe to dismiss

### Part 8: Convert AdminPricing Edit Dialog

Update `src/pages/admin/AdminPricing.tsx`:
- Replace the pricing edit `Dialog` with `MobileSheet`

### Part 9: Add Swipe Navigation to CustomerBookings Tabs

Update `src/pages/customer/CustomerBookings.tsx`:
- Wrap the booking list area with swipe handlers from `useSwipeNavigation`
- Swipe left = next tab (upcoming -> past -> all)
- Swipe right = previous tab (all -> past -> upcoming)
- Add smooth CSS transition when switching tabs

### Part 10: Add Swipe Navigation to CustomerBook Steps

Update `src/pages/customer/CustomerBook.tsx`:
- Add swipe handlers to step content area
- Swipe left = next step (if `canNext()` passes)
- Swipe right = previous step
- Maintains existing button navigation as fallback

### Part 11: Update Existing Sheet/Dialog UI Components

Update `src/components/ui/sheet.tsx`:
- Remove the X close button from `SheetContent` for consistency
- The PortalHeader already uses `side="bottom"` so removing X makes it consistent

---

### Technical Details

**Files to create (3):**
- `src/components/ui/mobile-sheet.tsx` -- Vaul Drawer wrapper
- `src/components/ui/mobile-alert-sheet.tsx` -- Alert confirmation bottom sheet
- `src/hooks/use-swipe-navigation.ts` -- Touch swipe hook

**Files to modify (7):**
- `src/components/PortalHeader.tsx` -- Use MobileSheet
- `src/components/BookingDetailSheet.tsx` -- Use MobileSheet
- `src/pages/customer/CustomerAddresses.tsx` -- Replace Dialog + AlertDialog
- `src/pages/provider/ProviderJobs.tsx` -- Replace Dialog
- `src/pages/admin/AdminPricing.tsx` -- Replace Dialog
- `src/pages/customer/CustomerBookings.tsx` -- Add swipe between tabs
- `src/pages/customer/CustomerBook.tsx` -- Add swipe between steps

**Dependencies:** Already installed -- `vaul` (for Drawer/bottom sheet) and `embla-carousel-react` (available but swipe hook is simpler for this use case).

