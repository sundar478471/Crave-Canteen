# Crave Canteen — Feature Status Matrix

| Feature | Classification | Notes |
| --- | --- | --- |
| Student Registration & Login | **IMPLEMENTED AND TESTED** | `POST /api/auth/register`, `POST /api/auth/login`, `scrypt` + HTTP-only cookies |
| Staff & Admin Login & RBAC | **IMPLEMENTED AND TESTED** | Role separation (`STUDENT`, `FACULTY`, `STAFF`, `ADMIN`), `requireRole` |
| Session Management, CSRF & Lockout | **IMPLEMENTED AND TESTED** | DB-backed sessions, `X-CSRF-Token`, Origin check, 5-attempt lockout |
| Food Menu & Real-Time Stock | **IMPLEMENTED AND TESTED** | `GET /api/menu` joined with `inventory` (`stock - reserved`) |
| Atomic Order Creation & Idempotency | **IMPLEMENTED AND TESTED** | `BEGIN IMMEDIATE` transaction, server-computed totals, `idempotency_requests` |
| Arrival Verification (`Booked` → `Arrived`) | **IMPLEMENTED AND TESTED** | Single-use `ARR-...` token, 15-min TTL, replay & cross-purpose protection |
| Kitchen Preparation (`Arrived` → `Preparing` → `Ready`) | **IMPLEMENTED AND TESTED** | Rejects `Booked` → `Preparing`, optimistic concurrency `version` |
| Collection Verification (`Ready` → `Collected`) | **IMPLEMENTED AND TESTED** | Single-use `COL-...` token, finalizes stock deduction |
| Order Cancellation & Expiry Stock Release | **IMPLEMENTED AND TESTED** | Allowed only in `Booked`; releases `reserved_quantity` |
| Kitchen & Admin Dashboards | **IMPLEMENTED AND TESTED** | Live DB stats, user management, inventory movements, audit logs |
| Payment Gateway (Razorpay) | **IMPLEMENTED AND TESTED** (Runtime `DISABLED` without keys) | Server order creation, HMAC-SHA256 checkout & webhook verification, and refund adapter implemented & tested; requires `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` in `.env` for live checkout |
| WhatsApp Notifications | **NOT_INTEGRATED** | `WhatsappService` explicitly reports `NOT_INTEGRATED` |
| Camera QR Scanner (Staff Portal) | **DISABLED** | Replaced with manual token entry (`ARR-...` / `COL-...`) in `StaffPortal.tsx` |
| SMTP Email Notifications | **IMPLEMENTED BUT NOT FULLY VERIFIED** | Requires live `SMTP_USER` / `SMTP_PASS` credentials |
| Cloud Firestore Rules (`firestore.rules`) | **IMPLEMENTED BUT NOT FULLY VERIFIED** | Hardened rules authored; dry-run deploy returned `403` in this environment |
