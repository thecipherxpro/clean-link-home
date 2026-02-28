

# Fix Backend + Rebuild Onboarding + Pet Details

## Overview

Fix signup data persistence, rebuild onboarding into a multi-step data collection flow for both customers and providers, add a deterministic colored avatar component, and extend pet tracking with pet type and caged/free status.

---

## 1. Database Migration

### Add `gender` column
- Create enum `gender_type` with values: `male`, `female`, `other`
- Add nullable `gender` column to `profiles`

### Add pet detail columns to `addresses`
- Add `pet_type` column (text, nullable) -- e.g. "dog", "cat", "bird", "other"
- Add `pet_caged` column (boolean, nullable, default false) -- whether the pet is caged or free-roaming

### Fix `handle_new_user` trigger
- Update to also save `phone` and `country` from signup metadata into the `profiles` row

```text
profiles table changes:
+------------------+
| + gender         |  (gender_type enum, nullable)
+------------------+

addresses table changes:
+------------------+
| + pet_type       |  (text, nullable)
| + pet_caged      |  (boolean, nullable, default false)
+------------------+
```

---

## 2. Rebuild Onboarding Page

Replace the current informational slides with a multi-step form.

### Customer Onboarding (2 steps):
- **Step 1 -- Personal Details**: Phone number (required), Gender (male/female/other radio)
- **Step 2 -- Home Address**: Label (default "Home"), street, city, postal code, state/province (Canada only), country (pre-filled from profile), property type, bedrooms, pets toggle. If pets enabled: pet type selector (dog/cat/bird/other) and caged-or-free toggle. Optional instructions.

### Provider Onboarding (2 steps):
- **Step 1 -- Personal Details**: Phone number (required), Gender
- **Step 2 -- Personal Address**: Same address form as customer (for verification/security)

On completion:
- Save gender and phone to `profiles`
- Insert address into `addresses` table with `is_self = true`
- Set `onboarding_completed = true`

---

## 3. Update Addresses Page -- Pet Details

Update `CustomerAddresses.tsx` form dialog to show pet type and caged/free fields when `has_pets` is toggled on:
- Pet type: select with options (dog, cat, bird, other)
- Caged or free: toggle/switch

Update the address card display to show pet type and status when present.

---

## 4. Deterministic Colored Avatar Component

Create `src/components/UserAvatar.tsx`:
- Props: `firstName`, `lastName`, `avatarUrl`, `size` (sm/md/lg)
- Hash the full name to pick from a palette of 8 colors
- Show white initials on the colored circle
- Falls back to avatar image if `avatarUrl` is provided

Replace avatar usage in:
- `CustomerProfile`
- `ProviderProfile`
- `AdminUsers`
- Any other pages with user avatars

---

## 5. Update AuthContext

Add `gender` to the `Profile` interface to match the new column.

---

## 6. Translations

Add keys for: `gender`, `male`, `female`, `other`, `personal_details`, `home_address`, `your_address`, `step_x_of_y`, `pet_type`, `dog`, `cat`, `bird`, `pet_caged`, `pet_free`, `caged_or_free`

---

## Files to Change

| File | Action |
|------|--------|
| Database migration | Add gender enum/column, pet columns on addresses, fix trigger |
| `src/components/UserAvatar.tsx` | New -- reusable colored avatar |
| `src/pages/Onboarding.tsx` | Rewrite -- multi-step form with address + pet details |
| `src/pages/customer/CustomerAddresses.tsx` | Add pet type + caged/free fields |
| `src/contexts/AuthContext.tsx` | Add `gender` to Profile interface |
| `src/i18n/translations.ts` | Add new translation keys |
| `src/pages/customer/CustomerProfile.tsx` | Use UserAvatar |
| `src/pages/provider/ProviderProfile.tsx` | Use UserAvatar |
| `src/pages/admin/AdminUsers.tsx` | Use UserAvatar |

