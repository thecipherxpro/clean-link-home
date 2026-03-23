

## Analysis: Active Booking Detail Pages

### Current Issues

**CustomerActiveJob.tsx** (745 lines):
- Provider section (lines 386-434) is a **custom inline implementation** with manual avatar, star rating, and icon-button chat/call actions — does NOT use the standardized `ProviderBannerCard` component
- Duplicates layout patterns already solved by `ProviderBannerCard` (purple theme, role badge, Message/Call action bar)
- Address section appears **twice** — once as a map+address block (lines 438-469) and again as a labeled section inside the Details tab (lines 508-541)
- The "Service" tab (lines 610-688) has a hardcoded grid of cleaning services that aren't dynamic — they don't reflect the actual booking package
- Bottom sticky button is always "Receipt" even during active statuses where it adds no value

**ProviderActiveJob.tsx** (714 lines):
- Customer section (lines 328-337) uses the generic `UserProfileCard` component — does NOT use the emerald-themed `CustomerBannerCard` with rating stars, role badge, and contact actions
- Missing chat navigation for the provider to message the customer
- No earnings breakdown visible at a glance (buried in Receipt tab)

### Plan

#### 1. CustomerActiveJob — Replace inline provider section with `ProviderBannerCard`

Remove lines 386-434 (the custom provider section with manual avatar + chat/call icon buttons). Replace with:
```
<ProviderBannerCard
  providerId={booking.provider_id}
  firstName={providerProfile.first_name}
  lastName={providerProfile.last_name}
  avatarUrl={providerProfile.avatar_url}
  rating={avgRating}
  reviewCount={reviewCount}
  phone={providerProfile.phone}
  onChat={() => navigate(`/customer/chat?booking=${booking.id}`)}
/>
```

Remove the duplicate address section (lines 508-541 inside the Details tab) since it's already shown as a map block above. Remove the `iconChat` and `iconCall` SVG imports (no longer needed).

#### 2. ProviderActiveJob — Replace `UserProfileCard` with `CustomerBannerCard`

Remove lines 328-337 (the `UserProfileCard` usage). Replace with:
```
<CustomerBannerCard
  customerId={booking.customer_id}
  firstName={customerProfile.first_name}
  lastName={customerProfile.last_name}
  avatarUrl={customerProfile.avatar_url}
  phone={customerProfile.phone}
  onChat={() => navigate(`/provider/chat?booking=${booking.id}`)}
/>
```

Remove the separate Directions/Call buttons section (lines 340-355) since `CustomerBannerCard` already provides the Call action, and add a Directions button inline or below the map instead.

#### 3. Add Earnings Hero to ProviderActiveJob

Add a compact earnings card (matching the `ProviderJobDetail` black hero style) above the tabs, showing:
- Total price, platform fee, and provider earnings at a glance
- Visible without needing to navigate to the Receipt tab

#### 4. Minor cleanups

- **CustomerActiveJob**: Remove the hardcoded "Services Included" grid in the Service tab — replace with the actual package name + extras from the booking data (matching the pattern in `ProviderJobDetail`)
- Remove `UserProfileCard` import from ProviderActiveJob, add `CustomerBannerCard`
- Remove `iconChat`/`iconCall` imports from CustomerActiveJob

### Files to Modify

| File | Changes |
|------|---------|
| `src/pages/customer/CustomerActiveJob.tsx` | Replace inline provider section with `ProviderBannerCard`; remove duplicate address; fix Service tab |
| `src/pages/provider/ProviderActiveJob.tsx` | Replace `UserProfileCard` with `CustomerBannerCard`; add earnings hero; add chat navigation |

