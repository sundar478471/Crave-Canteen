# Crave Canteen — Project Audit Report

**Project Name:** Crave Canteen (`P-2024-28-EI-156` / `P040`, Team Visioneers)  
**Audit Baseline Commit:** `1107ab0` (preserved on Git branch `backup/original-main`)  
**Audit Date:** 2026-12-15

---

## 1. Framework & Runtime Stack

| Layer | Technology | Version | Entrypoint / Root |
| --- | --- | --- | --- |
| **Runtime** | Node.js | `v24.16.0` | `tsx backend/src/server.ts` |
| **Frontend** | React + Vite + Tailwind CSS | React `19.2.4`, Vite `6.4.1`, Tailwind `4.3.3` | `index.html` → `src/index.tsx` → `src/App.tsx` |
| **Backend** | Express + TypeScript | Express `5.2.1`, TypeScript `5.8.2` | `backend/src/server.ts` → `backend/src/app.ts` |
| **PWA** | `vite-plugin-pwa` | `1.2.0` | `vite.config.ts` |
| **Charts & Icons** | `recharts`, `lucide-react` | `3.8.0`, `0.563.0` | `src/components/staff/StaffPortal.tsx` |

### Duplicate / Legacy Roots Discovered
- **Frontend:** Active root is `src/`. Unused/duplicate copies exist in `frontend/src/` and root (`App.tsx`, `index.tsx`, `components/`, `services/`).
- **Backend:** Active root is `backend/src/`. Unused/duplicate copies exist in `server/` and root (`server.ts`, `firebase-server.ts`).
- **Firestore Rules:** Duplicated in `firestore.rules` and `database/firestore/rules/firestore.rules`.

---

## 2. Database & Persistence Assessment

- **SQLite / Recovery Reference:** No SQLite database or `better-sqlite3` integration existed in the repository prior to repair.
- **Firestore:** Configured via `firebase-applet-config.json` and `firebase-service-account.json` (`backend/src/config/firebase.ts`). Both `firestore.rules` files had `allow read, write: if true;` across all collections.
- **Client `localStorage`:** `src/services/api/apiClient.ts` (`localStore`) acted as the de facto database for users, menu, orders, stock, and audit logs, with `MemoryStorage` fallback.
- **Backend In-Memory State:** `QrService.redeemedTokens` (`Set<string>`), `PdfService.receiptCache` (`Map`), and `rateLimiter` (`Map`) were all volatile in-memory structures lost on restart.

---

## 3. Existing API Routes (`backend/src/app.ts`)

| Method | Path | Protection | Behavior in Baseline |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ status, environment, timestamp }` |
| `GET` | `/api/auth/profile/:uid` | **None** | Reads Firestore `users/:uid` |
| `POST` | `/api/auth/profile` | **None** | Writes arbitrary user profile to Firestore |
| `GET` | `/api/menu` | Public | Returns static `MENU_ITEMS` from `shared/constants` |
| `POST` | `/api/orders` | **None** | Generates PDF receipt + sends email/mock-WhatsApp; does not validate prices/stock or persist order |
| `GET` | `/api/orders/:id/receipt` | **None** | Streams PDF receipt for any order ID |
| `POST` | `/api/orders/status-update` | **None** | Sends email/notification; does not enforce state machine |
| `POST` | `/api/orders/verify-voucher` | **None** | Verifies HMAC token against in-memory `Set` |
| `GET` | `/api/users/:id` | **None** | Reads Firestore `users/:id` |
| `POST` | `/api/ai/statement` | **None** | Formats spending statement |
| `POST` | `/api/notifications/send-whatsapp` | **None** | Logs mock WhatsApp message to console |
| `POST` | `/api/reports/send-email` | **None** | Generates financial PDF and emails it |

---

## 4. Authentication & Authorization Assessment

- `authMiddleware` and `requireRole` exist in `backend/src/middleware/` but are **not mounted on any route**.
- `authMiddleware` falls back to `req.user = { id: token }` without verification when `adminAuth` is unavailable.
- Frontend `AuthScreen.tsx` has login for Student/Faculty/Kitchen, but **no student registration UI**.
- `src/services/api/apiClient.ts` seeds hardcoded demo passwords (`123456`) and hashes passwords client-side with a static salt (`_cravecanteen_secure_salt_2026`) using SHA-256.
- No HTTP-only session cookies, no CSRF protection, no session expiration/invalidation, and no login rate-limiting/lockout.

---

## 5. Deployment & Environment Configuration

- `vercel.json` is configured as a static Vite SPA (`dist/`) with no serverless API routing for `backend/src/`.
- `firebase.json` is configured for Firebase Hosting (`dist/`) + Firestore rules.
- `vite.config.ts` injects `process.env.GEMINI_API_KEY` into the client bundle (`define`), risking API key exposure if set.
- `index.html` contains a stale `<script type="importmap">` pointing to `esm.sh` alongside Vite bundling.
- `infrastructure/docker/Dockerfile` and `docker-compose.yml` exist in the repository.
