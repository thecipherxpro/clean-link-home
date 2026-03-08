

## Plan: iOS-Native Pull-to-Refresh and Apple UI Polish

### Problem Analysis
The pull-to-refresh system works but has issues:
1. The `PullToRefresh` wraps the entire `<Routes>` in App.tsx — this means touch events bind to a wrapper div, but content scrolls at document level, causing gesture detection conflicts
2. The indicator UI uses colored circles with shadows — not iOS-native
3. Bottom nav and headers still have visual weight that conflicts with Apple HIG (borders, pill animations, bold weights)

### Changes

**1. Refine Pull-to-Refresh Hook (`src/hooks/use-pull-to-refresh.ts`)**
- Always bind touch listeners to `document` (not container) since we use document-level scrolling
- Remove `containerRef` dependency for scroll detection — just check `window.scrollY <= 0`
- Add `requestAnimationFrame` batching for smoother state updates during pull
- Keep the 5-phase state machine but tighten the rubber-band curve

**2. Redesign Pull-to-Refresh Indicator (`src/components/PullToRefresh.tsx`)**
- Replace the colored circle with an iOS-style minimal spinner:
  - `pulling`: A small rotating arrow that flips when threshold reached
  - `refreshing`: Native-style thin spinning arc (CSS, no Loader2 icon)
  - `success`: Subtle checkmark that fades, no green background — just a muted foreground check
- Position indicator as a fixed overlay at top-center, not pushing content down (iOS pattern)
- Remove `motion.div` content displacement — iOS doesn't push content, it reveals the spinner behind the content via overscroll
- Use a simple fade + scale spring, no rotation on the arrow

**3. Apple-ify Bottom Navigation (`src/components/BottomNav.tsx`)**
- Replace the `bg-primary/10` pill with a simpler iOS-style approach: just tint the active icon/label with the primary color, no background pill
- Remove the `AnimatePresence` + `motion.div` layoutId pill animation (over-designed per Apple HIG)
- Add a subtle `border-t border-border/50` top separator (iOS tab bars have a hairline)
- Increase touch target: ensure each button is min 44px tap area
- Use `font-medium` instead of `font-bold` for labels (calmer)

**4. Refine PortalHeader (`src/components/PortalHeader.tsx`)**
- Home variant: reduce avatar ring from `ring-[2.5px]` to `ring-[1.5px] ring-border` (subtler)
- Reduce greeting font from `font-extrabold` to `font-bold` (less aggressive)
- Sub-page variant: remove the filled `bg-primary` back button circle — use a plain `ArrowLeft` icon (iOS native back pattern)
- Remove `border-b border-border` from sub-page header — use spacing/shadow separation instead (or just a hairline)

**5. Global CSS Touch (`src/index.css`)**
- No changes needed — safe areas and scroll behavior already correct

### Files Modified
- `src/hooks/use-pull-to-refresh.ts` — document-level listeners, cleaner scroll detection
- `src/components/PullToRefresh.tsx` — iOS-native spinner indicator, no content push
- `src/components/BottomNav.tsx` — remove pill animation, add hairline border, calmer typography
- `src/components/PortalHeader.tsx` — subtler avatar ring, native back button, lighter weights

