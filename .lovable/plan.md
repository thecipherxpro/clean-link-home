

## Redesign Provider Public Profile Page

### Overview
Transform the current basic `ProviderPublicProfile.tsx` into a modern, professional, native mobile app-style profile page that customers see when they tap "View Profile" from the applicant list. The page will display all provider information set from the Provider Settings page in a visually rich, sectioned layout.

---

### Design Structure (top to bottom)

**1. Hero Section with Cover Gradient**
- A decorative gradient header area (primary color fading to background) behind the avatar
- Large centered avatar (overlapping the gradient edge for depth)
- Full name below avatar, bold and prominent
- Country flag + location label underneath
- "Provider" role badge (subtle pill badge)

**2. Quick Stats Row**
- Horizontal row of 3 stat cards in a grid:
  - Years of experience (briefcase icon + number)
  - Transport mode (matching icon + label)
  - Pet preference (paw icon + Yes/No)
- Each card: rounded-2xl, bordered, icon colored with primary, compact layout

**3. About / Bio Section**
- Section header with FileText icon + "About" label
- Bio text in a bordered card with relaxed line-height
- Only shown if bio exists

**4. Contact & Details Section**
- Section header with "Details" label  
- Info rows in a bordered card, each row showing:
  - Phone number (with Phone icon)
  - Gender (if set)
  - Language preference
- Clean list layout with subtle separators between rows

**5. Sticky Header**
- Same pattern as all other portal pages: backdrop-blur header with back button + "Provider Profile" title
- Uses the existing back-button styling (`rounded-xl border border-border bg-card`)

---

### Technical Details

**File to modify (1):**
- `src/pages/provider/ProviderPublicProfile.tsx` -- Complete redesign

**What changes:**
- Add a decorative gradient hero behind the avatar for visual depth
- Fetch `gender` and `language` fields alongside existing fields from `profiles` table
- Restructure into clearly separated visual sections with section headers
- Add contact/details section showing phone, gender, language
- Improve the loading skeleton to match the new layout
- Keep the same route (`/provider-profile/:userId`) and data flow
- Use existing components: `UserAvatar`, `Skeleton`, icons from lucide-react
- All text bilingual (EN/PT) using the existing `language` variable pattern

**No database or routing changes needed** -- all fields are already in the `profiles` table and the RLS policy "Providers viewable by authenticated" already allows customers to read provider profiles.

