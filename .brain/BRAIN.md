# Project brain

Running log for Claude sessions working across skandx-mobile, skandx-backend, and
skandx-frontend. Updated via "brain update" after a feature/fix, or by the
after-compact hook. Append new entries at the end.

## 2026-12-28 — security-audit fixes (6 picked topics)

**Files changed** (all uncommitted — nothing committed/pushed this session):
- skandx-mobile: `.gitignore`, `AGENTS.md` (brain-upkeep setup), `src/app/pdf.tsx`,
  `src/app/property/[id].tsx`, `src/app/auth/reset-password.tsx`, `src/app/advisor/[id].tsx`,
  `src/app/request/[id].tsx`, `src/lib/supabase.ts` (+ test), `src/lib/sharePending.ts` (new, + test),
  `src/lib/types.ts`, plus unrelated-to-this-topic in-flight changes already present before this
  session's security work (tabs/profile/listings screens, `Ionicons.tsx`, `TabHeader.tsx`,
  `ProfileAvatar.tsx`, `QuietRefreshControl.tsx`, `webcrypto.ts`, removed `StatusBarScrim.tsx`).
- skandx-backend: `app.py`, `test_app_security.py`.
- skandx-frontend: `frontend/src/App.jsx`, `frontend/src/views/AdminView.jsx`,
  `frontend/src/components/Modals/PasswordRecoveryModal.jsx` (new),
  `frontend/src/lib/saleNotice.js` (new, + test).

**Decisions and why:**
- Backend `persist_property_update`'s `guard_pending` stays narrow — keyed on the *sent*
  `new_status == PENDING_ADMIN_APPROVAL`, not the row's current status. Broadening it to
  `staff_edit` alone looks tighter but breaks the intended "pull back to PENDING_STAFF_REVIEW,
  edit, resubmit" workflow (`test_staff_edit_is_refused_while_a_listing_waits_for_approval`
  asserts that must still succeed). Tried the broader guard, it failed that test, reverted.
- Mobile Sale Notice (`pdf.tsx`, `property/[id].tsx`): shows the real host next to "Bank sale
  notice" instead of building a bank/portal host allow-list — no allow-list infra exists yet,
  and naming the real host closes the "hidden host under a trusted title" deception without new
  list-maintenance machinery, mirroring how the website already opens the link in a real tab.
- PKCE `flowId` binding (mobile reset-password/callback, audit findings #2/#3): confirmed
  `@supabase/supabase-js` 2.120.0 supports `experimental.appendPkceFlowIdToRedirects` and
  `exchangeCodeForSession(code, {flowId})` exactly as the audit suggests — but did **not** enable
  it. Its own docs warn that an exact-match entry in Supabase's redirect-URL allow list stops
  matching once `sb_flow_id` is appended, and the redirect silently falls back to the Site URL —
  i.e. flipping this on would break Google sign-in and password reset for every user unless the
  Supabase dashboard's redirect allow list is changed to wildcards first. That's a live
  production auth setting change, so left it unimplemented and flagged for an explicit decision.
- Frontend `AdminView.jsx`: gated the Edit and "Send to Admin" buttons behind
  `canReviewCandidates || isSuperAdmin`, matching the backend's `STAFF_CANDIDATE_REVIEW_ROLES`
  check, so non-reviewer staff (FIELD_EXECUTIVE, RELATIONSHIP_TEAM) no longer see controls the
  backend will now 403 on. Pure UX fix — `App.jsx`'s `handleVerifyProperty` catch block already
  rolled back optimistic updates and surfaced `err.message` on any failure, so the security
  backstop was solid even before this.

**New commands:** none new; reused the existing scratch-copy backend test command (see
skandx-backend-tests memory), `npx tsc --noEmit` / `npx expo lint` / `npx jest` for mobile,
`npm test` / `npm run build` (from `frontend/`) for the frontend.

**Open TODOs:**
- Supabase dashboard Auth → Rate Limits / Attack Protection settings: not yet checked
  (read-only check still needed — one of the six picked topics).
- PKCE `flowId` binding: implementation known, not applied — needs the user to decide on the
  Supabase redirect-allow-list wildcard change first (see decision above).
- Backend findings #3 (unauth 10 MiB body read before auth, DoS), #4 (non-string link-scheme
  bypass), #5 (anyone can lock the admin account), #6 (lead RPC accepts unverified propertyId),
  #7 (fail-open when `admin_users` reads return no rows) — real, outside the six picked topics,
  not fixed.
- Frontend findings #1 (logout reports success even if the revoke call fails) and #2 (plaintext
  email/password linger in `AuthModal` state) — outside the six picked topics, not fixed.
- Mobile finding #1 (unverified custom URL scheme `skandx://`, needs associatedDomains /
  intentFilters with autoVerify) — outside the six picked topics; larger architectural item
  (needs an https universal-link domain).

## 2026-12-28 — committed and pushed; listings snapshot repaired

- All three repos committed and pushed to `rajkrish` (mobile `8ea9c8d`, backend `e8049eb`,
  frontend `87c8a86`). This supersedes the "all uncommitted" note above.
- Backend `data/auctions_data.json`: removed 3 placeholder rows from the old ingestion script and
  restored 2 real listings that the working copy had dropped.
- Next: mobile UI improvements.

## 2026-12-28 — property detail screen

- Built-up area chip hidden when it only repeats the sq ft figure; photo counter added.
- Card order: price, schedule, risks, bank and sale notice, then location and the rest.
- `LocationMapPreview.web.tsx` stubs the map so the web preview can start (`expo-maps` is native only).
