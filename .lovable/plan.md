

# Clinlix – Home Cleaning Marketplace PWA

## Overview
A bilingual (English / Portuguese-PT) mobile-first PWA connecting customers with freelance home cleaners in Portugal and Canada. Clean & minimal design with a blue & white brand palette.

---

## 1. Foundation & Setup
- **PWA Configuration** – Installable app with service worker, manifest, and mobile meta tags
- **Bilingual System** – Language switcher (EN / PT-PT) with full translation support across all screens
- **Supabase Backend** – Authentication, database, real-time features, and role-based access (Admin, Service Provider, Customer)
- **Blue & white design system** – Clean, minimal UI with consistent spacing and modern components

---

## 2. Authentication & Onboarding

### Login Screen
- Modern floating-label animated inputs for email and password
- Language toggle visible on login

### Signup Flow
- Step 1: Select role (Customer or Service Provider)
- Step 2–4: Stepped form collecting role-specific info (name, phone, country, etc.)
- Country selection (Portugal or Canada) determines address format and validation

### First-Login Onboarding
- Role-specific welcome slides explaining key features
- Skippable but shown only on first login

---

## 3. Customer Portal

### Bottom Navigation
Home | Book | Bookings | Chat | Profile

### Home Dashboard
- Welcome banner with avatar and name
- Quick-book shortcut, upcoming bookings, and notifications

### Address Management (up to 5)
- Label each address (e.g. "Mom's Home", "Office")
- If for someone else: add their name and contact
- Property details per address: Type (apartment/house), number of beds, pets (yes/no), special instructions
- Address validation based on country (Portugal vs Canada format)

### Booking Flow
- Select an address → auto-fills property details
- Package automatically determined by property layout:
  - **Bachelor** – Kitchen, bathroom, living room, surfaces, vacuuming (1.5 hrs)
  - **1-Bed** – Same inclusions (2 hrs)
  - **2–4 Bed** – Same inclusions (2.5–3.5 hrs)
- Optional extras (each adds 20 min): Drawer cleaning (per room), Storage, Blinds, Windows
- Select preferred date/time
- Review summary with total time → Confirm & post to Job Market

### Bookings Page
- List of active, upcoming, and past bookings with status

### Job Responses
- When a provider applies, customer sees their profile (bio, rating, photo)
- Accept or reject – rejected jobs return to the job board

### Chat Page
- Messaging with matched service providers

### Profile & Settings
- Edit personal info, manage addresses, language preference, notification settings

---

## 4. Service Provider Portal

### Bottom Navigation
Dashboard | Jobs | Bookings | Wallet | Profile

### Dashboard
- Welcome banner with avatar
- Today's jobs, earnings summary, quick stats

### Job Market
- Browse available cleaning jobs posted by customers
- Filter by location, date, property size
- View job details and apply

### Bookings
- Accepted jobs with schedule view
- Mark jobs as started / completed

### Wallet
- Earnings history and balance (payment integration placeholder for Stripe later)

### Profile (public-facing)
- Bio, photo, service areas, availability, ratings/reviews
- Visible to customers when they review applications

### Settings
- Account settings, language, notifications, availability schedule

---

## 5. Admin Portal

### Sidebar Navigation (desktop-friendly but mobile-accessible)
Dashboard | Users | Pricing | Bookings | Analytics

### Dashboard
- Platform overview: total users, active bookings, revenue stats

### User Management
- View, search, approve, and suspend customers & providers

### Pricing Management
- Set and update package prices per country (Portugal / Canada)
- Configure base times and extra service pricing

### Booking Oversight
- View all bookings across the platform
- Resolve disputes, cancel/modify bookings

### Analytics Dashboard
- Charts for revenue trends, booking volume, user growth, popular areas

---

## 6. Pricing System (Database-Driven)

| Package | Includes | Base Time |
|---------|----------|-----------|
| Bachelor | Kitchen, bathroom, living room, surfaces, vacuuming | 1.5 hrs |
| 1-Bed | Same | 2 hrs |
| 2-Bed | Same | 2.5 hrs |
| 3-Bed | Same | 3 hrs |
| 4-Bed | Same | 3.5 hrs |

**Extras** (each +20 min): Drawer cleaning (per room), Storage cleaning, Blinds cleaning, Window cleaning

Prices configurable by Admin per country.

---

## 7. Database Structure
- **Users & Auth** – Supabase Auth with role-based access
- **Profiles** – Role-specific profile data
- **User Roles** – Separate roles table (admin, customer, provider)
- **Addresses** – Up to 5 per customer with property details
- **Packages & Pricing** – Country-specific pricing managed by admin
- **Bookings** – Full booking lifecycle (posted → applied → accepted → completed)
- **Job Applications** – Providers apply, customers accept/reject
- **Chat/Messages** – Real-time messaging between matched users
- **Wallet/Transactions** – Earnings tracking for providers (Stripe placeholder)

---

## Implementation Approach
We'll build this in phases, starting with auth and core flows, then expanding portals. Since this is a large app, we'll tackle it incrementally — beginning with the foundation, authentication, and customer booking flow, then the provider and admin portals.

