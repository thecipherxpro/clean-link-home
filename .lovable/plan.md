

# Active Job Workflow: Status Steps, Timer, Directions, Calls, and Extra Time Requests

## Overview

This is a major feature that adds a complete live job workflow for providers with real-time sync to the customer portal. When a provider opens an accepted booking, they get a full-screen active job view with step-by-step status progression, a countdown timer, directions/call buttons, and an "additional time" request system that requires customer approval.

---

## Database Changes

### 1. Add new booking statuses to the `booking_status` enum

Add three new values: `on_the_way`, `arrived`, `job_started`

```text
Current: posted | applied | accepted | in_progress | completed | cancelled
New:     posted | applied | accepted | on_the_way | arrived | job_started | in_progress | completed | cancelled
```

### 2. New columns on `bookings` table

- `job_started_at` (timestamptz, nullable) -- when the provider started the timer
- `extra_time_minutes` (integer, default 0) -- total approved extra time added

### 3. New table: `extra_time_requests`

Tracks each request from provider for additional time, requiring customer approval.

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | default gen_random_uuid() |
| booking_id | uuid FK -> bookings | not null |
| provider_id | uuid | not null |
| reason | text | not null, explanation from provider |
| minutes | integer | default 20 |
| status | enum(pending, approved, rejected) | default pending |
| created_at | timestamptz | default now() |
| responded_at | timestamptz | nullable |

RLS policies:
- Providers can INSERT their own requests (provider_id = auth.uid())
- Provider + Customer of the booking can SELECT
- Customer of the booking can UPDATE (to approve/reject)

Enable realtime on `extra_time_requests` and `bookings` so both sides get live updates.

---

## New Status Step Flow (Provider Side)

The provider sees a stepper/progress bar showing the job lifecycle:

```text
Accepted --> On the Way --> Arrived --> Start Job --> [Timer Running] --> Job Finished
```

Each step updates the booking status in the database. Both customer and provider see the current status in real-time.

| Step | Status Value | Action |
|---|---|---|
| 1 | accepted | Default after customer accepts provider |
| 2 | on_the_way | Provider taps "On the Way" |
| 3 | arrived | Provider taps "Arrived" |
| 4 | job_started | Provider taps "Start Job" -- starts countdown timer, sets `job_started_at` |
| 5 | completed | Provider taps "Job Finished" (after timer ends) -- must upload photo |

---

## New Page: `ProviderActiveJob.tsx`

A dedicated full-screen page at route `/provider/active-job/:bookingId` containing:

### Top Section
- Status stepper showing all 5 steps with current step highlighted
- Customer profile card (name, avatar)

### Action Buttons Row
- **Get Directions**: Opens `google.com/maps/dir/` or native maps app with the booking address
- **Call**: `tel:` link using either the customer's phone or the on-site contact phone (from `addresses.contact_phone` if `is_self = false`, otherwise from `profiles.phone`)

### Map Section
- Same Google Maps embed already used in the app

### Timer Section (visible only after "Start Job")
- Countdown timer showing remaining time
- Time calculation breakdown:
  - Package base time (from `packages.base_time_minutes`)
  - Each extra adds its `time_minutes` (typically 20 min each)
  - Plus any approved `extra_time_minutes`
  - Total = base + extras + approved extra time
- Small text explanation: "Package: 2h + Window Cleaning: 20m + Drawer Cleaning: 20m = 2h 40m"
- When timer hits zero: prompt modal appears

### Timer End Prompt
When countdown finishes, a modal/sheet appears with two options:
1. **Job Finished** -- navigates to photo upload step, then sets status to `completed`
2. **Request Additional Time** -- opens a sheet where provider writes a reason (required), sends a 20-minute extension request to the customer

### Photo Upload (on "Job Finished")
- Provider takes/selects a photo as proof of completion
- Stored in Supabase storage bucket
- Then booking status updates to `completed`

---

## Customer Side: Live Status Updates

### BookingDetailSheet enhancements
- Show the current step in the stepper (same visual as provider but read-only)
- New statuses (`on_the_way`, `arrived`, `job_started`) displayed with appropriate colors/labels
- Subscribe to realtime changes on the booking row

### Extra Time Request Notification
- When provider requests extra time, customer sees a prompt (inline in the booking detail or as a toast + sheet)
- Shows: provider's reason, the 20-minute extension
- Two buttons: **Approve** or **Reject**
- On approve: updates `extra_time_requests.status = 'approved'` and increments `bookings.extra_time_minutes += 20`
- On reject: updates `extra_time_requests.status = 'rejected'`
- Provider gets real-time feedback via Supabase realtime subscription

---

## Translation Keys

Add all new labels in both EN and PT:
- on_the_way / A caminho
- arrived / Chegou
- start_job / Iniciar Trabalho
- job_finished / Trabalho Concluído
- request_extra_time / Solicitar Tempo Extra
- time_is_up / Tempo Esgotado
- extra_time_reason / Motivo do tempo extra
- approve / Aprovar
- reject / Rejeitar
- get_directions / Obter Direções
- call_customer / Ligar ao Cliente
- photo_proof / Foto de Prova
- timer_breakdown / Cálculo do Tempo
- status_on_the_way, status_arrived, status_job_started

---

## Files to Create/Modify

| File | Action |
|---|---|
| `supabase/migrations/...` | Add enum values, new columns, new table, RLS, realtime |
| `src/pages/provider/ProviderActiveJob.tsx` | **NEW** -- full active job screen |
| `src/components/JobStatusStepper.tsx` | **NEW** -- reusable stepper component |
| `src/components/ExtraTimeRequestSheet.tsx` | **NEW** -- provider writes reason |
| `src/components/ExtraTimeApprovalSheet.tsx` | **NEW** -- customer approves/rejects |
| `src/App.tsx` | Add route `/provider/active-job/:bookingId` |
| `src/components/BookingDetailSheet.tsx` | Add stepper, realtime subscription, extra time approval UI |
| `src/pages/provider/ProviderBookings.tsx` | Link accepted bookings to active job page |
| `src/i18n/translations.ts` | Add all new keys |

---

## Technical Notes

- **Realtime subscriptions**: Use `supabase.channel()` with `postgres_changes` on `bookings` (filter by id) and `extra_time_requests` (filter by booking_id) for live sync between customer and provider.
- **Timer logic**: Calculated client-side from `job_started_at` + `total_time_minutes` + `extra_time_minutes`. Uses `setInterval` for countdown display. Resilient to page refresh (recalculates from stored `job_started_at`).
- **Photo storage**: Uses existing `avatars` bucket pattern, or a new `job-photos` bucket for completion photos.
- **Directions**: Uses `https://www.google.com/maps/dir/?api=1&destination={encoded_address}` which works on both mobile and desktop, opening native maps on mobile.

