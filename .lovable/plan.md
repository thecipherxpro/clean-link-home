

# Full Notification System

## Overview

Build a complete in-app + web push notification system with: a `notifications` database table, a Notifications screen for all roles, push notification support via VAPID keys, and automatic welcome notification on login.

---

## 1. Database: `notifications` table

Create via migration:

```sql
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'general',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  data jsonb DEFAULT '{}'
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users delete own notifications" ON public.notifications
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "System inserts notifications" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (true);
```

Also create a `push_subscriptions` table to store user push endpoints:

```sql
CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own subscriptions" ON public.push_subscriptions
  FOR ALL TO authenticated USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
```

---

## 2. Notifications Screen (`src/pages/notifications/NotificationsPage.tsx`)

A native mobile-style notification screen shared across all roles:

- Accessible via the bell icon in `PortalHeader` (navigate to `/{role}/notifications`)
- Shows notifications grouped by date (Today, Yesterday, Earlier)
- Each item: icon based on type, title, body, relative time, read/unread indicator
- Swipe-to-delete or delete button
- "Mark all as read" action in header
- Empty state with bell illustration
- Uses React Query hook `useNotifications` for data

### Routes added to App.tsx:
- `/customer/notifications` — ProtectedRoute customer
- `/provider/notifications` — ProtectedRoute provider
- `/admin/notifications` — nested admin route

---

## 3. React Query Hook (`src/hooks/use-notifications.ts`)

- `useNotifications(userId)` — fetches all notifications ordered by created_at desc
- `useUnreadCount(userId)` — separate lightweight query for badge count
- Mutation helpers: `markAsRead`, `markAllRead`, `deleteNotification`

---

## 4. Unread Badge on Bell Icon

Update `PortalHeader.tsx`:
- Import `useUnreadCount` hook
- Show a red dot/count badge on the bell icon when unread > 0
- Bell icon navigates to `/{role}/notifications`

---

## 5. Web Push via VAPID Keys

### 5a. Generate VAPID keys and store as secrets
- Use the secrets tool to request `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`
- Also expose the public key client-side as `VITE_VAPID_PUBLIC_KEY` (public, stored in code)

### 5b. Edge function: `send-push-notification`
- Receives `{ user_id, title, body, data }` 
- Looks up `push_subscriptions` for that user
- Sends web push using the `web-push` library with VAPID credentials
- Also inserts into `notifications` table (in-app record)
- Icon URL: `/icons/icon-192.png` (the app logo)

### 5c. Client-side push subscription (`src/lib/push-notifications.ts`)
- `requestPermissionAndSubscribe(userId)` function
- Registers service worker, calls `pushManager.subscribe` with VAPID public key
- Saves subscription (endpoint, p256dh, auth) to `push_subscriptions` table
- Helper to check if already subscribed

---

## 6. Login Welcome Notification Flow

In the auth redirect page (`Index.tsx`) or in `AuthContext`:
- After successful login + profile loaded, wait 3 seconds
- Call `requestPermissionAndSubscribe(user.id)` to trigger the native permission prompt
- On permission granted, send a welcome push notification via the edge function:
  - Customer: "Welcome back! Ready to book your next cleaning?"
  - Provider: "Welcome back! Check available jobs in your area."
  - Admin: "Welcome back! Your admin dashboard is ready."
- The push shows the Clinlix logo (`/icons/icon-192.png`) as the notification icon
- The notification also appears in the in-app notifications list

---

## 7. Translations

Add to both EN and PT in `translations.ts`:
- `notifications`, `mark_all_read`, `no_notifications`, `delete_notification`, `notification_welcome_customer`, `notification_welcome_provider`, `notification_welcome_admin`, `today`, `yesterday`, `earlier`

---

## Files Created
- `src/pages/notifications/NotificationsPage.tsx` — shared notification screen
- `src/hooks/use-notifications.ts` — React Query hooks
- `src/lib/push-notifications.ts` — push subscription helpers
- `supabase/functions/send-push-notification/index.ts` — edge function

## Files Modified
- `src/App.tsx` — add notification routes for all 3 roles
- `src/components/PortalHeader.tsx` — bell icon badge + navigation
- `src/i18n/translations.ts` — notification strings
- `src/pages/Index.tsx` — 3-second delayed permission request + welcome notification
- Database migration — `notifications` + `push_subscriptions` tables

## Secrets Required
- `VAPID_PUBLIC_KEY` — also stored in code as it's a public key
- `VAPID_PRIVATE_KEY` — stored as edge function secret

