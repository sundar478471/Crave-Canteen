# Crave Canteen — Bugs & Vulnerabilities Found

**Baseline Commit:** `1107ab0` (`backup/original-main`)

---

## Critical Security Vulnerabilities

1. **Wide-Open Firestore Security Rules (`firestore.rules`, `database/firestore/rules/firestore.rules`)**
   - Every collection (`users`, `menu`, `orders`, `ingredients`, `stock_movements`, `notifications`, `metadata`, `settings`) had `allow read, write: if true;`. Any unauthenticated client could read/overwrite/delete all data.
2. **Unauthenticated & Unprotected Backend API (`backend/src/routes/*`)**
   - `authMiddleware`, `requireRole`, and `validateRequiredFields` were never attached to any route. Anyone could call `POST /api/auth/profile`, `POST /api/orders/verify-voucher`, `GET /api/orders/:id/receipt`, or `POST /api/orders/status-update`.
3. **Insecure Auth Middleware Fallback (`backend/src/middleware/auth.middleware.ts`)**
   - When `adminAuth` is null, `authMiddleware` accepts any non-empty Bearer token as `req.user = { id: token }` with no signature or session verification.
4. **Client-Side Authentication & Weak Hashing (`src/services/api/apiClient.ts`)**
   - Passwords hashed in the browser with SHA-256 and a hardcoded static salt (`_cravecanteen_secure_salt_2026`) instead of server-side `scrypt`/`argon2`/`bcrypt` with per-user random salts.
   - Hardcoded default demo password (`123456`) in `DEFAULT_USERS`.
5. **No Session Cookies or CSRF Protection**
   - User identity persisted in `localStorage` (`cravecanteen_user`) and trusted by the client without server-verified HTTP-only session cookies or CSRF tokens.
6. **Client-Side Secret Exposure Risk (`vite.config.ts`)**
   - `define` exposed `process.env.GEMINI_API_KEY` and `process.env.API_KEY` into the frontend bundle.
7. **Hardcoded HMAC Secret Fallback (`backend/src/services/qr/qr.service.ts`)**
   - Used literal fallback `'cravecanteen-secure-signed-voucher-key-2026'` when `QR_HMAC_SECRET` / `GEMINI_API_KEY` was unset.

---

## Critical Functional & Architectural Bugs

8. **No Server-Authoritative Database or Transactions**
   - Orders, prices, totals, stock deductions, and status transitions were executed in frontend `localStorage` (`localStore`) instead of an atomic server database transaction.
   - Clients could tamper with prices, `userId`, `status`, or stock quantities.
9. **Race Conditions on Stock Reservation**
   - Simultaneous orders for the last available portion could oversell stock because there were no atomic SQLite/DB `BEGIN IMMEDIATE` transactions or `CHECK (reserved_quantity <= stock_quantity)` constraints.
10. **No Idempotency or Payload-Bound Retry Protection**
    - Duplicate order submissions or retries with modified payloads were not tracked in a durable `IdempotencyRequests` table.
11. **Missing Arrival vs. Collection State Machine & Token Separation**
    - `OrderStatus` jumped directly from `Booked` → `Preparing` → `Ready` → `Collected` without an `Arrived` state or separate single-use, purpose-specific `ArrivalTokens` and `CollectionTokens`.
    - `QrService` stored redeemed tokens in an in-memory `Set`, losing replay protection on server restart.
12. **Simulated Payment & Notification Claims**
    - `UpiPaymentModal.tsx` and `apiClient.ts` simulated UPI/wallet payments as `PAID` without a real payment gateway.
    - `WhatsappService` logged to console (`isMock: true`) while returning `{ success: true }`.
13. **Missing Student Registration Flow (`src/components/auth/AuthScreen.tsx`)**
    - `AuthScreen.tsx` only rendered a Sign In form with no Student Registration tab/form.
14. **Static Menu Endpoint (`backend/src/controllers/menu.controller.ts`)**
    - `GET /api/menu` returned hardcoded `MENU_ITEMS` instead of persisted database records.
15. **Unused Test Suites (`tests/*`, `jest.config.cjs`)**
    - `npm test` only ran `scripts/verify/run-tests.ts` (18 unit/mock tests); there were no real HTTP integration, concurrency, RBAC, or workflow state-machine tests against a running backend.
16. **Stale Importmap in `index.html`**
    - `index.html` included an `esm.sh` `<script type="importmap">` alongside Vite-bundled React 19.
