

## Plan: Refactor Profile Page, Edit Profile Screen, and Header Fixes

### Changes Overview

1. **Avatar border → white** in `ProfileHeader.tsx`
2. **Separate "View Public Profile" button and "Complete your profile" banner** into two distinct elements on `ProfilePage.tsx`
3. **New Edit Profile sheet/page** matching the attached design exactly (for providers; simplified for customers)
4. **Database migration** to add `cleaning_types` (text array) and `languages_spoken` (text array) columns to `profiles` table

---

### 1. Database Migration

Add two new columns to `profiles`:
```sql
ALTER TABLE public.profiles ADD COLUMN cleaning_types text[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN languages_spoken text[] DEFAULT '{}';
```

---

### 2. `ProfileHeader.tsx` — Avatar Border White

Change `border-foreground` → `border-white` on the Avatar element (line 88).

---

### 3. `ProfilePage.tsx` — Separate View Profile & Completion Banner

Split the current `ProfileCompletionBanner` into two separate UI elements:

- **"View Public Profile" button**: A bordered card/button with an eye icon and text, navigates to `/profile/:userId`. Always visible.
- **"Complete your profile" banner**: Only shown when `completionPercent < 100`. Shows the progress ring, "Complete your profile" title, subtitle text, and an "Edit now →" link that opens the Edit Profile page. Uses amber/warning color scheme per the design.

---

### 4. New `EditProfileSheet.tsx` — Full Edit Profile Page

Create `src/components/EditProfileSheet.tsx` as a full-screen sheet/page matching the attached design:

- **Header**: X (close) button, "Edit Profile" title, "Save" text button (right)
- **Provider fields** (matching design exactly):
  - **Bio** — Textarea
  - **Gender** — Chip toggle group: Female, Male, Non-binary, Prefer not to say
  - **Languages Spoken** — Multi-select chip toggle: English, Portuguese, French, Spanish
  - **Years of Experience** — Number input with "years" suffix
  - **Pet Friendly** — Switch toggle
  - **Cleaning Types** — Multi-select chip toggle: Residential, Commercial, Deep Clean, Move-out/Move-in, Post-construction
  - **Commute Methods** — Multi-select chip toggle: Car, Bus, Bicycle, Walk
- **Customer fields** (simplified): Only name, phone (already inline editable — the edit profile won't have provider-specific fields)
- Saves all fields to `profiles` table via Supabase update
- Uses chip/pill toggle pattern (black fill when selected, outlined when not) per the design

---

### 5. Route & Navigation

- Replace `/provider/settings` content with the new `EditProfileSheet` when navigating from the profile page
- OR: Open `EditProfileSheet` as a sheet/drawer from `ProfilePage` "Edit now" link
- Update `ProfilePage` menu item "Edit Full Profile" to open the edit profile

---

### Files

| Action | File |
|--------|------|
| Migration | Add `cleaning_types`, `languages_spoken` to profiles |
| Edit | `src/components/ProfileHeader.tsx` — white avatar border |
| Edit | `src/components/ProfilePage.tsx` — separate View Profile button + Completion banner, add Edit Profile navigation |
| Create | `src/components/EditProfileSheet.tsx` — full edit profile screen |
| Edit | `src/components/ProfileCompletionBanner.tsx` — restyle to amber "Complete your profile" with edit link |
| Edit | `src/pages/provider/ProviderSettings.tsx` — replace with EditProfileSheet or redirect |

