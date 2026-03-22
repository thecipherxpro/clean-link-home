

## Plan: Convert Booking Details to Full Pages & Create Reusable Provider Banner Card

### Problem Summary

Currently there are **3 overlapping booking detail views** for customers:
1. **`BookingDetail.tsx`** (full page at `/customer/booking/:id`) — generic, used for all statuses
2. **`BookingDetailSheet.tsx`** (bottom sheet) — opened from CustomerBookings, has applicants, payment, reviews
3. **`CustomerActiveJob.tsx`** (full page at `/customer/active-job/:id`) — only for active/in-progress jobs

The bottom sheet (`BookingDetailSheet.tsx`) is unstable on mobile and duplicates logic from `BookingDetail.tsx`. The schedule detail is also a sheet inside `CustomerBookings.tsx`. There's no reusable provider banner card component.

### What Changes

**A. Create a reusable `ProviderBannerCard` component** — a card with avatar (with overlay role badge), name, text badge, star rating, and review count. Used across all booking detail pages.

**B. Create 5 status-specific full-page detail screens** replacing the generic `BookingDetail.tsx` and removing `BookingDetailSheet.tsx`:

| Page | Route | Statuses |
|------|-------|----------|
| `PostedBookingDetail` | `/customer/booking/:id` (posted/applied) | posted, applied — shows applicants, cancel |
| `UpcomingBookingDetail` | `/customer/booking/:id` (accepted) | accepted — shows provider banner, cancel & refund, chat/call |
| `ActiveBookingDetail` | `/customer/active-job/:id` | on_the_way, arrived, job_started — live tracker, timer, extra time |
| `CompletedBookingDetail` | `/customer/booking/:id` (completed) | completed — receipt, review, book again, completion photo |
| `RecurringBookingDetail` | `/customer/booking/:id` (with schedule_id) | any recurring — visit timeline, schedule info, per-visit details |

**C. Convert schedule detail sheet to full page** at `/customer/schedule/:id`.

### Implementation Details

**1. `ProviderBannerCard` component** (`src/components/booking/ProviderBannerCard.tsx`)
- Props: `providerId, firstName, lastName, avatarUrl, rating, reviewCount, onChat, onCall, onViewProfile`
- Layout: Large avatar (h-14 w-14) with an overlay badge at bottom-right showing role (e.g., "Provider" in small pill), name in bold, star rating row, review count text
- Colored border accent on card (purple for provider)
- Tappable avatar links to `/profile/:id`
- Action buttons row: Chat, Call, View Profile
- Responsive: works at 384px and up

**2. Smart Router in `BookingDetail.tsx`**
- Fetch booking, check status + schedule_id
- Render the appropriate sub-page component based on status
- No more sheets — everything is a full page with `PortalHeader showBack`

**3. Page designs (Uber-modern, mobile-first):**

All pages share:
- `PortalHeader` with back button
- Map section at top (Google Maps embed)
- `ProviderBannerCard` when provider is assigned
- Service details section (package, date, time, duration, extras)
- Property section (address, bedrooms, pets)
- Receipt section with price breakdown
- Reference footer (booking ID, created date)

Status-specific sections:
- **Posted**: Applicant list with accept/reject (moved from sheet), cancel button
- **Upcoming**: Status badge, cancel & refund button, chat/call actions
- **Active**: Live status banner, timer, stepper, extra time request
- **Completed**: Completion photo, review section (existing or CTA), book again button
- **Recurring**: Schedule info card, visit timeline, discount badge

**4. Schedule detail → full page** (`/customer/schedule/:id`)
- Move schedule detail sheet content from `CustomerBookings.tsx` into a new page
- Add pause/resume and cancel buttons
- Show linked bookings list

**5. Update navigation:**
- `CustomerBookings.tsx`: All card clicks navigate to `/customer/booking/:id` or `/customer/schedule/:id` (no more sheet opens)
- Remove `BookingDetailSheet.tsx` import and usage
- Remove schedule detail sheet from `CustomerBookings.tsx`
- Update `App.tsx` with new schedule route

### Files

| File | Action |
|------|--------|
| `src/components/booking/ProviderBannerCard.tsx` | **Create** — reusable provider card with avatar overlay badge, rating |
| `src/components/booking/PostedBookingDetail.tsx` | **Create** — posted/applied booking full page |
| `src/components/booking/UpcomingBookingDetail.tsx` | **Create** — accepted booking full page |
| `src/components/booking/CompletedBookingDetail.tsx` | **Create** — completed booking full page |
| `src/components/booking/RecurringBookingDetail.tsx` | **Create** — recurring multi-day booking full page |
| `src/pages/BookingDetail.tsx` | **Rewrite** — smart router that renders the right sub-page |
| `src/pages/customer/CustomerActiveJob.tsx` | **Update** — use ProviderBannerCard, keep as active job page |
| `src/pages/customer/CustomerScheduleDetail.tsx` | **Create** — schedule detail full page |
| `src/pages/customer/CustomerBookings.tsx` | **Update** — remove all sheet logic, navigate to pages instead |
| `src/components/BookingDetailSheet.tsx` | **Delete** — replaced by full pages |
| `src/App.tsx` | **Update** — add `/customer/schedule/:id` route |

