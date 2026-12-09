# SKANDX Mobile

Buyer-facing React Native app for the [SKANDX](https://skandx.in) bank auction property marketplace.

Built with **Expo SDK 58**, **React Native 0.88**, and **TypeScript**. Connects to the existing Python/FastAPI backend and Supabase Auth.

---

## Features

- **Browse auctions** — search, filter by district and property type, sort by price or deadline
- **Property detail** — gallery, reserve price, EMD, bid increment, key dates with live countdown
- **Compare** — side-by-side comparison of up to 3 properties
- **Watchlist** — save properties and pick up where you left off (synced across devices)
- **Advisor inquiry** — contact SKANDX for GENERAL or premium assistance (PAID types require the 5 % service-fee agreement)
- **Auth** — email / password and Google sign-in (PKCE flow)
- **Profile** — watchlist, recently viewed, and your submitted leads

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Expo SDK 58, React Native 0.88 |
| Language | TypeScript (strict) |
| Routing | Expo Router (file-based, `src/app/`) |
| Server state | TanStack Query v5 (infinite queries, optimistic mutations) |
| Auth | `@supabase/supabase-js` with chunked `expo-secure-store` adapter |
| Images | `expo-image` |
| Icons | `@expo/vector-icons` (Ionicons) |

---

## Project Structure

```
src/
├── app/                  # Expo Router screens
│   ├── (tabs)/           # Home, Listings, Profile
│   ├── property/[id].tsx # Property detail
│   ├── compare.tsx       # Side-by-side compare
│   ├── advisor/[id].tsx  # Inquiry / lead form
│   └── auth/             # Sign-in, sign-up, forgot-password
├── components/           # Shared UI (ListingCard, TypeBadge, …)
├── hooks/                # TanStack Query hooks (queries.ts)
├── lib/                  # API client, Supabase client, formatters, types
└── providers/            # AuthProvider, CompareProvider
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Expo CLI (`npm i -g expo`)
- iOS Simulator (macOS) or Android emulator

### Setup

```bash
git clone https://github.com/zenitroX/Skandx-mobile.git
cd Skandx-mobile
npm install
cp .env.example .env.local
```

Edit `.env.local` with your values:

```env
EXPO_PUBLIC_API_URL=https://<your-render-service>.onrender.com
EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
EXPO_PUBLIC_WEB_URL=https://skandx.in   # optional, used for share links
```

### Run

```bash
npx expo start          # starts Metro; scan QR with Expo Go
npx expo run:ios        # native iOS build
npx expo run:android    # native Android build
```

### Tests

```bash
npm test                # jest — 31 unit tests (format utilities, phone parser)
npm run typecheck       # tsc --noEmit
npm run lint            # eslint
```

---

## Environment Variables

All variables are prefixed `EXPO_PUBLIC_` and are bundled at build time (no runtime secret injection).  
**Never add** `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_JWT_SECRET`, or any backend secret to this project.

| Variable | Required | Purpose |
|----------|----------|---------|
| `EXPO_PUBLIC_API_URL` | Yes | Python/FastAPI backend base URL |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key (safe to bundle) |
| `EXPO_PUBLIC_WEB_URL` | No | Web app base URL for share links |

---

## Auth: Google Sign-In Setup

1. Add `skandx://auth/callback` to **Supabase Dashboard → Auth → URL Configuration → Redirect URLs**.
2. For production builds, add your `in.skandx.app` bundle ID to the OAuth client in Google Cloud Console.

---

## Important Notes

- **Listings are API-only.** Supabase direct `SELECT` on `auction_properties` was revoked in migration 004. All listing reads go through `GET /api/v1/auctions`.
- **Placeholder images.** When a property has no photos, the app shows a labelled "No photos available" notice. No stock images are substituted.
- **5 % service-fee agreement.** The agreement text in `src/app/advisor/[id].tsx` is marked `v1.0-proposed` and requires legal sign-off before launch.
- **Render cold starts.** The API client uses a 45 s timeout to handle Render free-tier spin-up latency.

---

## Contributing

Branch: `claude/project-thread-hct6rr` → PR to `main`.

```bash
git checkout -b feat/your-feature
# make changes
git push origin feat/your-feature
# open a PR on GitHub
```

---

## License

Proprietary — © 2026 SKANDX. All rights reserved.
