

## Plan: Database-Driven CTA Banner Carousel with Admin Management

### Overview
Create a reusable CTA banner carousel on the Customer Home page, powered by a new `cta_banners` database table. Admins can create/edit/delete banners from a new admin page. The banner design matches the attached screenshot exactly (rounded card, 62/38 grid split, large title, pill button, right-side image).

### Database

**New table: `cta_banners`**
```sql
CREATE TABLE public.cta_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  title_pt text,
  image_url text NOT NULL,
  image_alt text,
  button_text text NOT NULL,
  button_text_pt text,
  button_link text NOT NULL DEFAULT '#',
  bg_color text NOT NULL DEFAULT '#8AD79B',
  text_color text NOT NULL DEFAULT '#000000',
  button_bg_color text NOT NULL DEFAULT '#F1F1F1',
  button_text_color text NOT NULL DEFAULT '#000000',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cta_banners ENABLE ROW LEVEL SECURITY;

-- Everyone can read active banners
CREATE POLICY "Anyone reads active banners" ON public.cta_banners
  FOR SELECT TO authenticated USING (is_active = true OR has_role(auth.uid(), 'admin'));

-- Admin CRUD
CREATE POLICY "Admins insert banners" ON public.cta_banners
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update banners" ON public.cta_banners
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete banners" ON public.cta_banners
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'));
```

### New Files

**1. `src/components/CTABanner.tsx`** — Reusable banner card
- Uses the exact type and layout from the user's spec (62/38 grid, rounded-[34px], large bold title, pill button, right image)
- Accepts `CTABannerData` prop, renders with inline styles for dynamic colors
- Uses `navigate()` for internal links instead of `<a>` tags

**2. `src/components/CTABannerCarousel.tsx`** — Carousel wrapper
- Uses Embla carousel (already in project) with auto-play
- Fetches active banners from `cta_banners` ordered by `sort_order`
- Dot indicators below for pagination
- Shows skeleton loader while fetching
- Language-aware: uses `title_pt`/`button_text_pt` when Portuguese

**3. `src/hooks/use-cta-banners.ts`** — Data hook
- `useCtaBanners()` — fetches active banners for display
- `useAdminCtaBanners()` — fetches all banners for admin CRUD
- `useUpsertBanner()` / `useDeleteBanner()` — mutation hooks

**4. `src/pages/admin/AdminBanners.tsx`** — Admin management page
- List all banners with preview, toggle active, reorder
- Add/Edit form in a sheet: title (EN/PT), image URL upload to storage, button text, link, color pickers for bg/text/button colors
- Delete with confirmation

### Modified Files

| File | Change |
|------|--------|
| `src/pages/customer/CustomerHome.tsx` | Add `<CTABannerCarousel />` between Active Job Banner and Stats Row |
| `src/App.tsx` | Add `/admin/banners` route |
| `src/pages/admin/AdminDashboard.tsx` | Add "Banners" quick access card |
| `src/components/admin/AdminSidebar.tsx` | Add "Banners" nav link |

### Technical Details

- Banner images uploaded to existing `email-assets` bucket (public) or a new `banners` storage bucket
- Carousel uses `embla-carousel-autoplay` plugin (3s interval, stop on interaction)
- Dot indicators: small circles, active dot uses primary color
- Admin color pickers use native `<input type="color">` for simplicity
- Sort order managed by simple number input (lower = first)

