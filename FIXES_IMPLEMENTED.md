# Crave Canteen — Fixes Implemented

## 1. Server-Authoritative Database (`backend/src/db/database.ts`)
- Replaced volatile `localStorage` and in-memory `Set`/`Map` business state with **SQLite (`node:sqlite` `DatabaseSync`)** configured with WAL mode, foreign keys (`PRAGMA foreign_keys = ON`), `busy_timeout = 5000`, and `BEGIN IMMEDIATE` transactions (`runTransaction`).
- Created all 12+ required entities: `roles`, `users`, `sessions`, `categories`, `food_items`, `inventory`, `inventory_movements`, `orders`, `order_items`, `arrival_tokens`, `collection_tokens`, `order_events`, `idempotency_requests`, `audit_logs`, and `redeemed_vouchers`.
- Added `CHECK (stock_quantity >= 0)`, `CHECK (reserved_quantity >= 0)`, and `CHECK (reserved_quantity <= stock_quantity)` constraints on `inventory`.

## 2. Authentication, Sessions & Security (`backend/src/services/auth/session.service.ts`, `backend/src/middleware/*`)
- Implemented per-user salted `crypto.scryptSync` password hashing and `crypto.timingSafeEqual` verification (`backend/src/utils/crypto.ts`).
- Added Student Registration (`POST /api/auth/register`) forcing `STUDENT` role, Login (`POST /api/auth/login`) with 5-attempt lockout (15 minutes), `GET /api/auth/me`, `POST /api/auth/logout` (DB session revocation), and `POST /api/auth/change-password`.
- Issued `HttpOnly`, `SameSite=Lax`, `Secure` (in production) session cookies (`cc_session`) and CSRF cookies (`cc_csrf`) validated via `X-CSRF-Token` + `Origin` checks (`csrfAndOriginMiddleware`).
- Mounted `authMiddleware`, `csrfAndOriginMiddleware`, `requireRole`, and `rateLimiter` / `authRateLimiter` across all protected API routes.
- Hardened `firestore.rules` and `database/firestore/rules/firestore.rules` via `firestore-rules-author` to deny unauthenticated access and prevent client privilege escalation.

## 3. Atomic Ordering, Idempotency & State Machine (`backend/src/services/orders/order.service.ts`)
- Server-authoritative order creation: ignores client-supplied prices, totals, user IDs, and statuses; computes prices from `food_items`.
- Atomic stock reservation inside `BEGIN IMMEDIATE` transactions (`WHERE (stock_quantity - reserved_quantity) >= ?`).
- Durable payload-bound idempotency (`idempotency_requests` table): identical retries replay the original response; modified payloads with a reused key return `409 Conflict`.
- Enforced strict state machine: `Booked` → `Arrived` → `Preparing` → `Ready` → `Collected` (plus `Cancelled` and `Expired` only from `Booked`).
- Implemented cryptographically random, hashed, single-use, purpose-specific `ArrivalTokens` (`ARR-...`) and `CollectionTokens` (`COL-...`) with configurable 15-minute TTL (`TOKEN_TTL_MINUTES`).
- Added optimistic concurrency (`version` / `expectedVersion`) across order and inventory updates.

## 4. Payment & Notification Honesty
- Added `PaymentAdapter` (`backend/src/services/payment/payment.adapter.ts`) explicitly reporting `NOT_INTEGRATED` and refusing to simulate payments or refunds.
- Updated `WhatsappService` (`backend/src/services/notifications/whatsapp/whatsapp.service.ts`) to report `NOT_INTEGRATED` instead of returning `success: true`.

## 5. Frontend & Build Repairs
- Removed `GEMINI_API_KEY` / `API_KEY` client bundle exposure from `vite.config.ts`.
- Removed stale `esm.sh` importmap from `index.html`.
- Added `src/services/api/serverApi.ts` with `credentials: 'include'` and automatic `X-CSRF-Token` header injection.
- Updated `AuthScreen.tsx` (added Student Registration tab + server login), `App.tsx` (session restored exclusively from `/api/auth/me`), `CartView.tsx` (server-authoritative checkout + `NOT_INTEGRATED` payment notice), `OrderSuccessModal.tsx` & `OrderDetailsModal.tsx` (Arrival/Collection tokens, 5-step timeline, `Booked`-only cancellation), and `StaffPortal.tsx` (arrival verification, preparation/ready/collection workflow, inventory management, admin dashboard, user management, audit logs).
