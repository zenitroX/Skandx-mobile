# Website-style layout (reference only)

This is the layout of the SKANDX **website** (`skandx-frontend`) as first copied into the mobile
app, saved before the app was rebuilt with native mobile patterns. The app does **not** use this
layout any more. Only the website's **colours and component styles** were kept (see "What the app
kept" below). Use this file if you ever want the web-page look back.

The exact screen code from that version is in this folder as `.txt` files (not compiled):

| File | Screen |
|---|---|
| `home.tsx.txt` | Home: hero, search card, stats, feature cards, cities, inventory, about |
| `listings.tsx.txt` | Listings: serif page title, search, count + sort menu, filter sheet |
| `profile.tsx.txt` | Profile: Account Overview (greeting, profile card, advisory desk, watchlist) |
| `ListingCard.tsx.txt` | Full website listing card (tags, serif title, price panel, two buttons) |
| `FeaturedCard.tsx.txt` | Compact home inventory card |

To restore one, copy it over the matching file under `src/` and rename it back to `.tsx`.

## Page structure

### Home (`HomeView`)
1. Logo bar (`skandX` serif wordmark, amber X) and profile button.
2. Hero: small-caps eyebrow "SARFAESI ACT, 2002 & DRT BANK AUCTIONS", serif headline (31/36),
   grey lead paragraph.
3. Search card: three fake dropdown fields (state or district, property type, budget) and a navy
   "Explore" button. Each opens the filter sheet.
4. Four stat tiles in a 2 x 2 grid: assets listed, auctions tracked, auctioned asset value,
   registered buyers (small-caps label, serif number).
5. Three white "why SKANDX" cards, each with an icon, title and paragraph.
6. "Explore by City" with a "View all cities" pill and city tiles.
7. "Verified Auction Inventory" with a "View all" pill, a subtitle, then one card per row.
8. About SKANDX: eyebrow, serif heading, paragraph, three cards, "Read more" link.
9. Statutory notice in a grey panel.

### Listings (`PropertiesView`)
1. Serif title "Verified Bank Auction Listings" (28) and a two-line grey subtitle.
2. Search box (white, soft shadow) and a filter button with an active-count badge.
3. "Showing **N** verified bank auction properties" on the left, a "Sort: Ending Soon" dropdown on
   the right (Ending Soon, Newest, Reserve Low to High, Reserve High to Low).
4. Full listing cards, one per row, 16px apart.

### Profile (`DashboardView`, Account Overview)
1. Time-of-day greeting in serif ("Good evening, Rajesh"), one-line subtitle, "Explore Auctions".
2. Profile card: photo in a green (complete) or amber (incomplete) ring, name, "Verified bidder"
   pill, email, phone, "Edit profile" pill, and a grey "Buying criteria" panel (location, asset
   type, budget).
3. Navy "Advisory desk online" card: serif question, a gold call button and an outlined WhatsApp
   button.
4. Saved / Recent / Requests tabs and a white list card of watchlist rows.
5. About SKANDX and Log out.

## What the app kept (colours and component styles)

These live in `src/lib/colors.ts` and the shared components, and are used by the native screens.

| Token | Value | Use |
|---|---|---|
| `background` | `#F7F8FA` | Page canvas |
| `surface` | `#FFFFFF` | Cards |
| `surfaceSubtle` | `#F3F5F9` | Panels inside cards (price panel, criteria) |
| `primary` | `#165A8C` | Navy: main buttons, links, advisory desk card |
| `accent` | `#F0C811` | Gold: "View Details", call buttons, logo X |
| `onAccent` | `#1A263B` | Text on gold |
| `textPrimary` / `textSecondary` | `#1A263B` / `#52627A` | Headings and body |
| `successSoft` / `successText` | `#ECFDF5` / `#166534` | "Verified" badge |
| `warningSoft` / `warningText` | `#FFF4E2` / `#7C4A03` | "In 7 days", "Pending review" |
| `errorSoft` / `errorText` | `#FEF2F2` / `#991B1B` | "Today" |
| `neutralSoft` / `neutralText` | `#F1F5F9` / `#334155` | "Auction closed", type tag |
| `primaryLight` | `#EBF4FB` | "In 20 days", selected chips |
| `heart` | `#EF4444` | Saved heart |

Component styles kept: white cards with a soft navy-tinted shadow and no borders, rounded 14 to 16;
grey small-caps type tag next to a green "Verified" badge; serif (Newsreader) titles and Inter body;
tabular numbers for prices and dates; navy "Contact" plus gold "View Details" buttons; auction
status pills (closed, today, soon, later); the navy advisory desk card.

## Website data rules the app copies

- Buyer profile keys in Supabase `user_metadata`: `name`, `phone`, `city`, `preferredAssetType`,
  `preferredBudget`, `avatar_url` (older app builds used `full_name`, `preferred_asset_type`,
  `budget`). "Verified bidder" means phone and city are on file. See `buyerProfile` in
  `src/lib/display.ts`.
- Contact details and bidding portals come from the Supabase `site_settings` table, with the
  website's defaults as a fallback (`src/lib/siteSettings.ts`).
- Auction pills count Indian calendar days (`auctionStatus` in `src/lib/display.ts`).
- Place names drop repeats and "Unknown" (`cleanLocation` in `src/lib/listing.ts`).
