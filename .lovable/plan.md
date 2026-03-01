

## Uber-Style Customer Dashboard and Bottom Nav Redesign

### 1. Redesigned Bottom Navigation (Global)

**Problem**: Currently uses Lucide icons with only stroke-width change for active state, and the active detection logic can match multiple items simultaneously (e.g., `/customer` matches when on `/customer/bookings`).

**Fix - Active State Logic**: Change from `startsWith` matching to exact match only. The root paths (`/customer`, `/provider`, `/admin`) will only match on exact equality -- no prefix matching for any item.

**Fix - Outline/Fill Icon Style**: Replace Lucide icons with inline SVG icons that have two variants:
- **Inactive**: Outlined (stroke-only) icons in muted color
- **Active**: Filled icons in primary color with a subtle active indicator dot below the label

Each nav item will use a custom render function that switches between outline and fill SVG paths based on active state. This gives that native iOS/Android bottom tab feel.

**Visual improvements**:
- Active item gets filled icon + primary color + small dot indicator below label
- Inactive items get thin outline icons + muted color
- Slightly larger touch targets and cleaner spacing

### 2. Uber-Style Customer Dashboard

The current CustomerHome is minimal. The redesign adds structured sections:

**A. Greeting Section** (already exists via DashboardGreeting -- keep as-is)

**B. Quick Access Grid (2x2)** -- Four tappable cards with custom inline SVG icons:
- **Book Now** -- calendar/sparkle icon, navigates to `/customer/book`
- **My Bookings** -- clipboard icon, navigates to `/customer/bookings`  
- **Chat** -- message bubble icon, navigates to `/customer/chat`
- **My Addresses** -- location pin icon, navigates to `/customer/addresses`

Each card: rounded-2xl container, subtle background tint, professional SVG icon (40x40), bold label, small description text.

**C. Active Booking Banner** -- If there's an in-progress booking, show a prominent card with live status, provider name, and a "Track" button. Uses a gradient accent background.

**D. Upcoming Bookings Section** -- Enhanced booking cards with the custom booking SVG icon (already integrated), status badge, date/time/location info. "See All" link to bookings page.

**E. Quick Stats Row** -- Small horizontal stat pills showing:
- Total bookings count
- Active bookings count

### Technical Details

**Files to create:**
- `src/components/icons/NavIcons.tsx` -- SVG icon components with outline/fill variants for all nav items (Home, Book, Bookings, Chat, Profile, Dashboard, Jobs, Wallet, Users, Pricing, Analytics)

**Files to modify:**
- `src/components/BottomNav.tsx` -- Replace Lucide icons with NavIcons, fix active detection logic, add fill/outline switching and dot indicator
- `src/pages/customer/CustomerHome.tsx` -- Complete redesign with quick access grid, active booking banner, stats row, and enhanced upcoming bookings section
- `src/i18n/translations.ts` -- Add new translation keys: `my_addresses`, `total_bookings`, `active_now`, `track`, `see_all`, `quick_access`

**Active state fix (BottomNav)**:
```text
// Current (buggy): prefix matching catches parent routes
location.pathname.startsWith(item.path)

// Fixed: exact match only for all items
location.pathname === item.path
```

**Quick Access Card Structure:**
```text
+---------------------------+---------------------------+
|  [SVG Icon]               |  [SVG Icon]               |
|  Book Now                 |  My Bookings              |
|  Schedule a cleaning      |  View your bookings       |
+---------------------------+---------------------------+
|  [SVG Icon]               |  [SVG Icon]               |
|  Chat                     |  Addresses                |
|  Message your provider    |  Manage locations         |
+---------------------------+---------------------------+
```

Each icon will be a hand-crafted SVG with clean geometric lines matching the app's purple primary color palette, rendered at 40x40px inside a tinted circular or rounded-square container.

