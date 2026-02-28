

## Redesign JobDetailSheet with Sectioned Layout, Customer Profile Card, and Privacy Controls

### Overview
Completely rebuild the `JobDetailSheet` bottom sheet that providers see when tapping a job card. The new design uses clearly separated sections with headers, a reusable customer profile card with privacy masking, and a professional information hierarchy.

---

### Section Layout (top to bottom in the bottom sheet)

1. **Header** -- Status badge + package name + price (compact top bar)
2. **Customer Profile Card** -- Reusable `UserProfileCard` component with avatar, name visible, but phone/email masked with lock icon until booking is accepted
3. **Property Section** -- Full address, bedrooms count, property type icon, pet status; instructions hidden until accepted
4. **Booking Details Section** -- Date, time, duration, extras list, notes
5. **Reference Section** -- Booking reference ID + created date/time (full timestamp, not just date)
6. **Footer** -- Apply button or "Applied" badge

---

### Part 1: Create Reusable `UserProfileCard` Component

**New file: `src/components/UserProfileCard.tsx`**

A reusable card showing a user's profile with optional privacy masking:

- Props: `firstName`, `lastName`, `avatarUrl`, `phone`, `email`, `isRevealed` (boolean -- controls whether sensitive info is shown or masked)
- Layout: Avatar on the left, name + contact info on the right
- When `isRevealed = false`: phone shows as "*** *** ****" with a lock icon, email shows as "****@****.com" with lock icon, and a subtle label like "Available after acceptance"
- When `isRevealed = true`: shows actual phone and email
- Uses the existing `UserAvatar` component internally
- Wrapped in a rounded card with subtle border

### Part 2: Redesign `JobDetailSheet` with Sections

**Modified file: `src/components/JobDetailSheet.tsx`**

Expand the data interface to include customer profile info (fetched from `profiles` table via the `customer_id`). Restructure the body into clearly labeled sections:

**Header area (inside MobileSheetHeader):**
- Status badge ("Posted") on the left
- Package name as the title
- Price displayed prominently on the right

**Section 1 -- Customer Profile:**
- Section header label: "Customer" / "Cliente"
- Render the `UserProfileCard` with `isRevealed = false` (since this is a posted job, not yet accepted)

**Section 2 -- Property:**
- Section header label: "Property" / "Propriedade"
- Full address (street, city, postal code)
- Property type with icon (House/Apartment)
- Number of bedrooms with bed icon
- Pet status with paw icon (highlighted if has pets)
- Instructions row -- shows lock icon + "Visible after acceptance" when not accepted

**Section 3 -- Schedule and Booking:**
- Section header label: "Booking Details" / "Detalhes da Reserva"
- Scheduled date (formatted nicely: "Saturday, Feb 28, 2026")
- Scheduled time
- Estimated duration
- Extras as badge chips
- Notes (if any)

**Section 4 -- Reference:**
- Section header label: "Reference" / "Referencia"
- Booking ID (first 8 chars uppercase)
- Created timestamp: full date AND time (e.g., "Feb 28, 2026 at 14:32") -- using `format(parseISO(created_at), "MMM d, yyyy 'at' HH:mm")`

**Footer:**
- Same as current: Apply button or Applied badge

### Part 3: Update `ProviderJobs.tsx` Data Fetching

**Modified file: `src/pages/provider/ProviderJobs.tsx`**

- Expand the Supabase query to also fetch `customer_id` (already available) and then fetch customer profile data when opening the detail sheet
- The `JobWithDetails` interface adds `customer_id` and a `customer_profile` object
- When a job card is tapped, fetch the customer's profile (first_name, last_name, avatar_url) from `profiles` table using `customer_id`, then pass to `JobDetailSheet`

### Part 4: Update `JobDetailSheet` Props and Interface

Expand `JobData` interface to include:
- `status` (string)
- `created_at` (string) 
- `customer_id` (string)
- `customer_profile` with `first_name`, `last_name`, `avatar_url` (nullable fields)

Add `isAccepted` prop (boolean) to control whether sensitive customer info is revealed.

---

### Technical Details

**Files to create (1):**
- `src/components/UserProfileCard.tsx` -- Reusable profile card with privacy masking

**Files to modify (2):**
- `src/components/JobDetailSheet.tsx` -- Complete redesign with sectioned layout
- `src/pages/provider/ProviderJobs.tsx` -- Fetch customer profile data, pass to detail sheet

**No database changes needed** -- all required data (profiles.first_name, last_name, avatar_url, phone) is already available via existing tables and RLS policies (providers can read provider profiles, and customer profiles are readable by the booking query joining through customer_id).

**Note on RLS:** The `profiles` table has a policy "Providers viewable by authenticated" but it only covers provider profiles. We need to fetch customer profile info. Since the booking already exposes `customer_id`, we can fetch the profile in a separate query. If RLS blocks it, we will add a SELECT policy allowing authenticated users to read basic profile fields (first_name, last_name, avatar_url) for any user whose booking they can see, or handle it via an edge function. The plan accounts for this.

