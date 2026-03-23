

## Plan: Replace Provider Section in CustomerActiveJob with Screenshot Design

### What Changes

The current `ProviderBannerCard` on the customer active job page uses purple theming, a role badge overlay, and split Message/Call buttons. The screenshot shows a cleaner design:

- Simple rounded card with subtle gray border (no purple)
- Black circle avatar with white initials, no role badge
- Name bold on first line
- **Green (emerald) filled stars** + "X.X avg · Y jobs" text
- Chevron right for profile navigation
- Single full-width "Chat with [FirstName]" button with search/chat icon, centered, no Call button

### Implementation

**File: `src/pages/customer/CustomerActiveJob.tsx`** (lines 385-396)

Replace the `ProviderBannerCard` usage with an inline card matching the screenshot exactly:
- Rounded card with `border` (default gray, no purple)
- `UserAvatar` with `className="h-12 w-12 bg-foreground text-background"` for the black circle look
- Always show `StarRating` with `variant="customer"` (emerald green stars)
- Show "X.X avg · Y jobs" next to stars, or show 5 empty green stars + "New provider" if no reviews
- Single bottom button: `Search` icon + "Chat with {firstName}" text, centered, text-muted-foreground
- `ChevronRight` on the right side navigating to `/profile/:id`

No changes to the shared `ProviderBannerCard` component — this is a context-specific design for the active job page only.

### Files to Modify

| File | Change |
|------|--------|
| `src/pages/customer/CustomerActiveJob.tsx` | Replace `ProviderBannerCard` with inline card matching screenshot |

