

## Provider Onboarding, Job Details & Booking Workflow

### Overview
Three major improvements:
1. **Separate Provider Onboarding** -- a multi-step flow collecting avatar, bio, transport, pet preference, experience, and a personal address
2. **Job Detail View** -- full bottom sheet showing all booking details before applying
3. **Clear Customer-Provider Booking Workflow** -- customer can view applicants, accept/reject, and both sides see status updates

---

### Part 1: Database Changes

**Add new columns to `profiles` table:**
- `transport` (text, nullable) -- values: `car`, `bus`, `bicycle`, `walk`
- `ok_with_pets` (boolean, default `true`)
- `years_experience` (integer, nullable)

**Create `avatars` storage bucket** (public) with RLS policies so users can upload/read their own avatar images.

**Migration SQL:**
```sql
ALTER TABLE public.profiles ADD COLUMN transport text;
ALTER TABLE public.profiles ADD COLUMN ok_with_pets boolean DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN years_experience integer;

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Public avatar read" ON storage.objects FOR SELECT TO public
USING (bucket_id = 'avatars');
```

---

### Part 2: Provider Onboarding (4 steps)

Create `src/pages/ProviderOnboarding.tsx` with these steps:

**Step 1 -- Profile Photo & Bio:**
- Avatar upload (camera icon, tap to pick file, upload to `avatars` bucket)
- Bio textarea (500 char max)

**Step 2 -- Personal Details:**
- First name, last name, phone, gender (same as current onboarding)

**Step 3 -- Work Preferences:**
- Transport mode: Car, Bus, Bicycle, Walk (selectable chips)
- OK with pets: Yes/No toggle
- Years of experience: number input or select (0-20+)

**Step 4 -- Personal Address:**
- Same address form as current onboarding (street, city, postal code, country)
- Label defaults to "My Address" (for verification/security, not shown to customers)

On completion: save all fields to `profiles`, insert address, mark `onboarding_completed = true`.

**Update routing:**
- Modify `ProtectedRoute.tsx` to redirect providers to `/provider-onboarding` and customers to `/onboarding` when `onboarding_completed` is false
- Add `/provider-onboarding` route in `App.tsx`
- Keep existing `Onboarding.tsx` for customers only

---

### Part 3: Job Detail Bottom Sheet

Create `src/components/JobDetailSheet.tsx`:
- Full bottom sheet (MobileSheet) showing complete job details before applying
- Sections: Package name, price, full address (street + city), property type, bedrooms, pet status, date/time, duration, extras list, customer notes
- Footer with "Apply for Job" button (or "Applied" badge if already applied)

**Update `ProviderJobs.tsx`:**
- Tapping a job card opens the `JobDetailSheet` (instead of directly opening apply dialog)
- "Apply" button inside the detail sheet opens the apply message sheet

---

### Part 4: Customer-Provider Booking Workflow

**Update `BookingDetailSheet.tsx` for customer side:**
- When booking status is `posted`, show a section "Waiting for applicants..."
- When applications exist, show an "Applicants" section with provider cards (name, avatar, bio snippet, years experience, transport, pet preference)
- Each applicant card has "View Profile" and "Accept" buttons
- "Accept" updates `job_applications.status` to `accepted`, sets `bookings.provider_id`, and changes `bookings.status` to `accepted`
- Other applicants auto-rejected

**Update `ProviderBookings.tsx`:**
- Show provider's accepted/in-progress/completed bookings (where `provider_id = user.id`)
- Reuse the same card style as `CustomerBookings`
- Tap to view details in a booking detail sheet

**Update `ProviderPublicProfile.tsx`:**
- Show transport mode, pet preference, years of experience, and bio
- This is what customers see when reviewing applicants

---

### Part 5: AuthContext Update

Update `AuthContext.tsx` Profile interface to include new fields:
- `transport: string | null`
- `ok_with_pets: boolean`
- `years_experience: number | null`

---

### Technical Details

**Files to create (2):**
- `src/pages/ProviderOnboarding.tsx` -- 4-step provider onboarding
- `src/components/JobDetailSheet.tsx` -- Job detail bottom sheet for providers

**Files to modify (7):**
- `src/App.tsx` -- Add provider onboarding route
- `src/components/ProtectedRoute.tsx` -- Route providers to separate onboarding
- `src/contexts/AuthContext.tsx` -- Add new profile fields
- `src/pages/provider/ProviderJobs.tsx` -- Add job detail view before apply
- `src/components/BookingDetailSheet.tsx` -- Add applicant review for customers
- `src/pages/provider/ProviderBookings.tsx` -- Show provider's active bookings
- `src/pages/provider/ProviderPublicProfile.tsx` -- Show transport, pets, experience

**Database migration:** 1 migration adding columns + storage bucket

