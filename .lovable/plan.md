
Goal: perform a full workflow remediation of the app, starting with the blockers that currently prevent reliable testing, then standardize the codebase, secure the backend rules, and finish with full workflow QA and documentation.

1. Current audit summary

Critical blockers
- Build is currently broken: `@stripe/stripe-js` is imported in `src/components/payment/AddCardSheet.tsx` and `src/lib/stripe.ts`, but the package is not installed. This blocks full preview testing.
- Database trigger setup appears incomplete:
  - `handle_new_user()` exists, but the database shows no triggers attached.
  - `credit_provider_on_completion()` exists, but no triggers are attached.
  - Result: new signups may not automatically create profile/role/wallet records, and providers may not automatically receive earnings on completion.
- Role security is unsafe:
  - `user_roles` insert policy allows users to insert rows for themselves.
  - This can allow self-role assignment if not further restricted.
- Booking update security is too broad:
  - `bookings` update policy allows customer/provider/admin to update bookings directly.
  - This means workflow status changes are not strongly protected server-side.
- Chat workflow is incomplete:
  - Booking pages open generic chat routes, not the correct conversation.
  - `ChatView` does not support booking deep-link behavior even though the app design expects it.
- Recurring schedule pause/resume logic is impractical:
  - Pausing cancels future posted bookings.
  - Resuming does not recreate them.
  - This breaks the expected recurring workflow.
- Payment acceptance flow is split between UI and backend in a fragile way:
  - `useAcceptApplication` directly updates booking/application rows on the client.
  - Payment + accept + reject-other-applicants is not handled as one protected backend workflow.

High-priority code quality issues
- Service layer is only partially adopted. Many key pages still call the backend directly:
  - `BookingDetail.tsx`
  - `ChatView.tsx`
  - `ProviderOnboarding.tsx`
  - `ProviderActiveJob.tsx`
  - parts of customer/provider active job flows
- Mixed animation systems are used (`framer-motion` and `gsap`) without a clear standard.
- Package management is not standardized:
  - `package-lock.json`, `bun.lock`, and `bun.lockb` all exist.
  - Missing Stripe package suggests dependency drift.
- Mobile layout standards are inconsistent:
  - `ProtectedRoute.tsx` still uses `min-h-screen` instead of `min-h-[100dvh]`.
  - Some pages still use magic spacing values like `pb-24`, `pb-28`, `pb-52`, `bottom-[72px]`.

Workflow gaps / missing features
- No real notification center UI, even though `notifications` and `push_subscriptions` tables exist.
- Admin area is too shallow for a production workflow:
  - no role management
  - no package/extra activation management
  - no user detail views
  - no booking intervention tools
  - analytics and finance are read-only and inconsistent
- Chat list is missing expected productivity features:
  - search
  - booking-based entry
  - conversation status grouping
- Customer/provider workflow pages have duplicated booking fetch and status logic.
- Some summary metrics use inconsistent revenue logic across admin pages.

2. Confirmed workflow risk areas

Auth and onboarding
- Signup likely depends on a missing database trigger for profile/role/wallet creation.
- `AuthContext` expects `profiles` and `user_roles` to exist immediately after signup.
- If they do not exist, users can get stuck without role/profile initialization.
- `ProviderOnboarding.tsx` duplicates onboarding logic and bypasses the service layer.

Customer flow
- Booking wizard is mostly strong, but the bottom sticky action area uses fragile hardcoded spacing.
- Booking detail -> chat does not open the booking conversation directly.
- Recurring schedule pause/resume behavior is not user-friendly and can permanently disturb future visits.

Provider flow
- Job application flow is not fully protected or atomic.
- Active job status progression is controlled client-side with broad update permissions.
- Completion photo upload and status completion are handled directly in the page instead of a service/backend workflow.
- Provider wallet credit may not happen if the completion trigger is not attached.

Admin flow
- Admin pricing works only at a simple edit level.
- Admin users page is view-only.
- Admin dashboard/finance/analytics use different revenue logic and are not trustworthy enough for operations decisions.

Payments
- Build blocker prevents full testing right now.
- Accept application + payment confirmation should be one backend-controlled workflow.
- Refund logic exists, but full end-to-end consistency depends on trigger correctness and better transaction rules.

Messaging
- `ChatView` loads data directly and does extra per-booking queries.
- No deep-link from booking cards.
- No search, filtering, or conversation metadata.
- Mobile spacing is still older style in chat screens.

3. Phased remediation plan

Phase 0 — Restore a safe baseline
- Install and lock the missing Stripe browser dependency.
- Standardize one package manager and remove lockfile drift.
- Run typecheck and resolve remaining compile issues before any feature work.
- Produce a “build green” checkpoint so testing becomes reliable.

Phase 1 — Fix backend integrity and security first
- Add/restore the required database triggers:
  - new user trigger for profile/role/wallet creation
  - booking completion trigger for provider earnings credit
  - updated_at trigger where needed
- Tighten dangerous RLS policies:
  - prevent self-role escalation in `user_roles`
  - restrict booking status changes to controlled backend logic
  - restrict notification inserts
  - review `extra_time_requests` public policies
- Move critical lifecycle actions to protected backend flows:
  - accept provider + charge payment + reject other applicants
  - complete booking + credit wallet
  - refund booking + reverse financial entries
- Outcome: the app becomes safe enough to trust.

Phase 2 — Standardize service layer and workflow boundaries
- Create or expand services for:
  - auth profile bootstrap checks
  - booking detail fetch
  - active-job status transitions
  - chat conversations/messages
  - provider onboarding
  - admin pricing/users/bookings
- Remove direct backend calls from UI pages and make pages use service/query hooks only.
- Define one rule:
  - pages render
  - hooks fetch/cache
  - services mutate
  - backend functions protect sensitive workflows

Phase 3 — Repair broken user workflows end-to-end
- Auth flow
  - verify signup -> email verification -> login -> role/profile bootstrap -> onboarding redirect
- Customer flow
  - book once
  - create recurring series
  - pause/resume/cancel recurring schedules with correct future-visit behavior
  - accept provider with payment
  - message provider from exact booking
  - track active job
  - cancel/refund where allowed
- Provider flow
  - apply to one-off and recurring jobs
  - progress accepted booking through allowed status steps only
  - request extra time
  - upload completion photo
  - verify wallet and transaction result
- Admin flow
  - make pricing, user, booking, and finance workflows operational rather than view-only

Phase 4 — Mobile/PWA layout hardening
- Replace remaining `min-h-screen` with `min-h-[100dvh]`.
- Replace magic bottom spacing with shared mobile-safe utilities.
- Normalize sticky headers, sticky footers, and bottom-nav spacing across all pages.
- Fix chat, booking, and active-job pages for true mobile-only behavior.
- Keep the reusable bottom nav as the app-wide navigation standard.

Phase 5 — UX improvements for missing or weak features
- Chat
  - booking deep-link support
  - search
  - unread improvements
  - better empty/loading/error states
- Notifications
  - add a notification inbox screen if notifications are meant to be product-facing
- Admin
  - add role management UI
  - add package/extra enable-disable tools
  - add booking action controls
  - add drill-down views
- Analytics
  - use one shared financial calculation source for all admin pages

Phase 6 — Testing, documentation, and release hardening
- Create a written workflow test matrix for:
  - guest
  - customer
  - provider
  - admin
- Test on mobile breakpoints:
  - 320
  - 360
  - 375
  - 390
  - 414
  - tablet portrait
- Test online/offline and update behavior for the PWA.
- Document:
  - working workflows
  - broken workflows fixed
  - backend rules
  - service layer standards
  - route map
  - status transition rules
  - finance flow
- Add regression tests for critical flows where practical.

4. Priority order I recommend

Phase A: unblock build + secure backend
1. Fix Stripe dependency and build
2. Fix missing triggers
3. Fix dangerous role/booking RLS
4. Move payment acceptance to protected backend flow

Phase B: fix broken workflows
5. Repair signup/bootstrap flow
6. Repair booking-to-chat deep-link flow
7. Repair recurring pause/resume logic
8. Repair provider completion/earnings workflow

Phase C: standardize codebase
9. Finish service-layer migration
10. Standardize state/query/mutation boundaries
11. Standardize mobile layout spacing and viewport rules
12. Standardize analytics and admin calculations

Phase D: polish and documentation
13. Add missing admin and notification features
14. Perform full device workflow QA
15. Deliver final workflow documentation

5. Technical implementation notes

Recommended architecture standard
- React Query for server state
- Service layer for all mutations and reusable fetch logic
- Protected backend functions for sensitive workflows
- UI components stay presentational
- Page components compose hooks + services only

Files/areas that should be refactored early
- `src/components/payment/AddCardSheet.tsx`
- `src/lib/stripe.ts`
- `src/contexts/AuthContext.tsx`
- `src/components/ProtectedRoute.tsx`
- `src/components/ChatView.tsx`
- `src/pages/BookingDetail.tsx`
- `src/pages/ProviderOnboarding.tsx`
- `src/pages/provider/ProviderActiveJob.tsx`
- `src/hooks/use-accept-application.ts`
- `src/services/schedule-service.ts`
- `src/hooks/use-queries.ts`
- admin pages and admin service
- database policies and trigger migrations

Expected result after this plan
- App builds cleanly
- signup/login/onboarding are reliable
- booking/payment/provider acceptance is protected
- recurring schedules behave correctly
- chat opens the right conversation
- provider completion updates wallet correctly
- admin numbers become trustworthy
- mobile workflow feels consistent across screen sizes
