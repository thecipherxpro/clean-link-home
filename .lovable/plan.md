

## Plan: Redesign Customer Public Profile to Match Design

The design shows a **single scrollable page** (no tabs) for customers with a clean layout.

### Current vs Target
- **Current**: Customer public profile uses a tabbed layout (Reviews / Stats tabs)
- **Target**: No tabs — single scroll with avatar → name → rating → member since → stats grid → reviews list

### Changes to `src/pages/shared/PublicProfile.tsx`

**Customer layout (no tabs):**
1. **Header**: Back arrow (left), Share icon (right)
2. **Avatar block**: 96px circle with badge overlay + badge pill
3. **Name**: Centered, bold
4. **Rating row**: Single filled star + "4.8" + "(2 reviews)" text — no 5-star row
5. **Member since**: Gray text, e.g. "Member since Feb 2024"
6. **Stats grid**: 2-column, each card has an icon (top-left), large bold number, and small label — styled as rounded muted cards
7. **"Reviews from Providers"** section heading
8. **Review cards**: Each with avatar circle (initial), name, date, stars (right-aligned), comment text

**Key differences from current:**
- Remove `StickyTabBar` for customers entirely
- Show stats + reviews inline on one page
- Stats cards: icon positioned top-left (not centered), left-aligned text
- Add "Reviews from Providers" heading
- Rating display: single star icon + number + count (not full 5-star row)
- Add "Member since" line below rating

**Provider layout stays unchanged** (tabbed About/Stats/Reviews).

### Files
| Action | File |
|--------|------|
| Edit | `src/pages/shared/PublicProfile.tsx` — customer-specific single-page layout |

