# Skandaxis Mobile

Buyer-facing React Native app for the Skandaxis bank auction property marketplace.

Built with **Expo SDK 58**, **React Native 0.88**, and **TypeScript**. Connects to the existing Python backend and Supabase Auth.

---

## Features

- **Browse auctions** — soonest auction first; search, and filter by district, budget, property type and bank
- **Property page** — photos, reserve price, EMD, auction schedule, map (exact once staff set a pin), and the bank's sale notice inside the app
- **Saved** — save properties, synced to your account
- **Advisor requests** — ask the desk about a property (paid types require the 5 % service-fee agreement), follow each request's status, and follow up on WhatsApp or by phone
- **Account** — email / password and Google sign-in, password reset, edit profile, delete account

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
│   ├── (tabs)/           # Home, Listings, Saved, Profile
│   ├── property/[id].tsx # Property page
│   ├── advisor/[id].tsx  # Advisor request form
│   ├── requests.tsx      # My advisor requests
│   ├── request/[id].tsx  # One request: status, documents, follow-up
│   ├── edit-profile.tsx  # Edit profile
│   ├── pdf.tsx           # Bank sale notice viewer
│   └── auth/             # Sign-in, sign-up, password reset, Google callback
├── components/           # Shared UI (ListingCard, TabHeader, …)
├── hooks/                # TanStack Query and screen hooks
├── lib/                  # API client, Supabase client, formatters, types
├── providers/            # AuthProvider
└── theme/                # Light and dark themes
```

---

## Getting Started

### Prerequisites

- Node.js 20+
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
EXPO_PUBLIC_WEB_URL=https://skandx-frontend.vercel.app   # optional, used for share links
```

### Run

```bash
npx expo start          # starts Metro; scan QR with Expo Go
npx expo run:ios        # native iOS build
npx expo run:android    # native Android build
```

### Tests

```bash
npm test                # jest unit tests
npm run typecheck       # tsc --noEmit
npm run lint            # eslint
```

---

## Environment Variables

`EXPO_PUBLIC_` variables are bundled into the app at build time (no runtime secret injection).  
**Never add** `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_JWT_SECRET`, or any backend secret to this project.

| Variable | Required | Purpose |
|----------|----------|---------|
| `EXPO_PUBLIC_API_URL` | Yes | Python backend base URL |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key (safe to bundle) |
| `EXPO_PUBLIC_WEB_URL` | No | Web app base URL for share links |
| `GOOGLE_MAPS_ANDROID_API_KEY` | No | Map preview on Edit profile in Android builds |

---

## Auth: Google Sign-In Setup

1. Add `com.skandaxis.app://auth/**` to **Supabase Dashboard → Auth → URL Configuration → Redirect URLs**.
2. For production builds, add your `com.skandaxis.app` bundle ID to the OAuth client in Google Cloud Console.

---

## Important Notes

- **Listings are API-only.** Supabase direct `SELECT` on `auction_properties` was revoked in migration 004. All listing reads go through `GET /api/v1/auctions`.
- **Photos.** A property with no photos says so. Stock pictures that come with the data are labelled "Sample photo".
- **5 % service-fee agreement.** The text in `src/lib/agreement.ts` is marked `v1.1-proposed` and requires legal sign-off before launch.
- **Render cold starts.** The API client uses a 45 s timeout and keeps retrying while the server wakes.

---

## Contributing

Branch: `rajkrish` → pull request to `main`.

```bash
git checkout rajkrish
# make changes
git push origin rajkrish
# open a PR on GitHub
```

---

## License

Proprietary — © 2026 Skandaxis. All rights reserved.
