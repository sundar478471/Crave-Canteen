# Crave Canteen — Security Review

## Controls Implemented & Verified

1. **Password Security**: `crypto.scryptSync` (64-byte key) with 16-byte per-user random salt and `crypto.timingSafeEqual` verification. Plaintext passwords are never stored or returned.
2. **Session & Cookie Security**: 256-bit random session tokens hashed with SHA-256 in SQLite `sessions`. Delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies. Logout revokes the DB session immediately.
3. **CSRF & Origin Protection**: Cookie-authenticated mutations require `X-CSRF-Token` matched with `timingSafeEqual` against the session's `csrf_token`, plus `Origin` validation against `allowedOrigins`.
4. **RBAC & Server Authority**: Every protected endpoint enforces `authMiddleware` and `requireRole(...)`. Students cannot access staff/admin endpoints, cannot tamper with prices, ownership, or order states, and cannot cancel after arrival.
5. **Brute-Force & Rate Limiting**: General API rate limiter (300 req/min/IP), strict auth rate limiter (25 req/min/IP), and per-account lockout (5 failed attempts → 15-minute lock returning `423 Locked`).
6. **SQL Injection Prevention**: All SQLite queries use parameterized `?` bindings via `node:sqlite` prepared statements.
7. **Token Security**: Arrival (`ARR-...`) and Collection (`COL-...`) tokens are cryptographically random (`crypto.randomBytes`), stored as SHA-256 hashes, purpose-separated, single-use, and time-limited (15 minutes default).
8. **Secret & Client Bundle Protection**: Removed `GEMINI_API_KEY` injection from `vite.config.ts`, removed hardcoded HMAC fallback from `qr.service.ts`, and ignored `database/*.db*` and `firebase-service-account.json` in `.gitignore`.
9. **Firestore Rules Hardening**: Replaced `allow read, write: if true;` in `firestore.rules` and `database/firestore/rules/firestore.rules` with least-privilege, schema-validated rules.

## Remaining Security Recommendations for Production
- Set explicit `SESSION_SECRET`, `VOUCHER_SECRET`, `SEED_DEFAULT_PASSWORD`, and `ALLOWED_ORIGINS` in the production environment, and rotate any default seeded account passwords immediately after first login.
- Terminate TLS/HTTPS at the reverse proxy (Nginx/Caddy/Cloudflare) so `Secure` cookies are transmitted exclusively over HTTPS.
- Verify `firestore.rules` in Firebase CLI/CI with an authenticated project owner before deploying Firestore rules.
