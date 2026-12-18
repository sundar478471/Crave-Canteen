# Crave Canteen — Automated Test Report

**Execution Date:** 2026-12-15  
**Node.js Version:** `v24.16.0`

## 1. TypeScript Typecheck (`npm run typecheck`)
- **Command:** `tsc --noEmit`
- **Result:** **PASS** (`TYPECHECK_EXIT=0`, 0 errors)

## 2. Production Build (`npm run build`)
- **Command:** `vite build`
- **Result:** **PASS** (`BUILD_EXIT=0`, 1775 modules transformed, PWA bundle generated in `dist/`)

## 3. Unit & Engine Test Suite (`npm test` → `scripts/verify/run-tests.ts`)
- **Result:** **18 / 18 PASSED** (`UNIT_EXIT=0`)
  - Suite 1 (Shared Utils & Validation): 7/7 passed
  - Suite 2 (Security & Role Validation): 5/5 passed
  - Suite 3 (Local AI Engine & NLP): 3/3 passed
  - Suite 4 (Digital QR Voucher HMAC & Atomic Redemption): 3/3 passed

## 4. Full-Stack HTTP, Concurrency, Security & Workflow Suite (`npx tsx scripts/verify/full-e2e-suite.ts`)
- **Result:** **42 / 42 PASSED** (`E2E_EXIT=0`)
  - **Suite 1 — Auth, Cookies, CSRF & RBAC (12/12):**
    - Unauthenticated `GET /api/orders` returns `401`.
    - Student registration (`POST /api/auth/register`) sets `cc_session` + `cc_csrf`, forces `STUDENT`, omits `passwordHash`.
    - `GET /api/auth/me` verifies HTTP-only cookie session.
    - Cookie-authenticated `POST` without `X-CSRF-Token` returns `403`.
    - Student blocked from staff (`403`) and admin (`403`) endpoints; Staff blocked from admin (`403`).
    - Missing password returns `400`; 5 consecutive failed logins trigger `423 Locked`.
  - **Suite 2 — Menu, Server Pricing & Idempotency (7/7):**
    - `GET /api/menu` returns DB items.
    - Client-tampered `totalAmount` ignored; server calculates total from DB prices.
    - Order starts in `Booked` with `arrivalToken` and `paymentStatus: 'NOT_INTEGRATED'`.
    - Duplicate `Idempotency-Key` with identical payload replays original order (`200`, `replayed: true`).
    - Reused `Idempotency-Key` with modified payload returns `409 Conflict`.
    - Invalid food item returns `404`.
  - **Suite 3 — Concurrency & Atomic Stock Reservation (2/2):**
    - 5 simultaneous `POST /api/orders` requests for the last 1 portion of an item: **exactly 1 succeeded (`201`) and 4 were rejected (`409`)**.
  - **Suite 4 — Order State Machine & Token Security (13/13):**
    - Preparing before arrival rejected (`409`).
    - Invalid arrival token rejected (`400`); arrival token rejected for collection (`400`).
    - `Booked` → `Arrived` via arrival token (`200`); replayed arrival token rejected (`409`).
    - Stale `expectedVersion` rejected (`409`); cancellation after arrival rejected (`409`).
    - `Arrived` → `Preparing` → `Ready` (issues `collectionToken`).
    - Collection token rejected for arrival (`400`); `Ready` → `Collected` via collection token (`200`); replayed collection token rejected (`409`).
  - **Suite 5 — Cancellation, Expiry, Admin Stats & Persistence (8/8):**
    - Cancelling `Booked` order releases reserved stock back to `availableQuantity`.
    - Expiring stale `Booked` order releases reserved stock.
    - `GET /api/admin/dashboard` & `GET /api/admin/audit-logs` return real DB records.
    - `POST /api/auth/logout` invalidates session (`GET /api/auth/me` returns `401`).
    - Closing and reopening SQLite DB preserves all persisted records.

## 5. Checks Not Executed in Automated Browser
- Live interactive browser UI rendering and mobile/tablet viewport inspection in Chrome DevTools were not executed in this automated CLI pass; production bundle compilation (`vite build`) and TypeScript (`tsc --noEmit`) passed with 0 errors.
