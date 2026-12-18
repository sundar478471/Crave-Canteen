# Crave Canteen — API Documentation

All cookie-authenticated state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `X-CSRF-Token` matching the `cc_csrf` cookie and a valid `Origin`.

## Health
- `GET /api/health` — Public. Returns server status, `database: 'sqlite'`, and `paymentIntegration: 'NOT_INTEGRATED'`.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Public (rate-limited). Registers a `STUDENT` account and sets `cc_session` (`HttpOnly`) + `cc_csrf` cookies.
- `POST /api/auth/login` — Public (rate-limited, 5-attempt lockout). Authenticates user and sets session + CSRF cookies.
- `POST /api/auth/logout` — Auth + CSRF. Revokes session in DB and clears cookies.
- `GET /api/auth/me` — Auth. Returns current safe user profile, `csrfToken`, and `paymentIntegration` status.
- `POST /api/auth/change-password` — Auth + CSRF. Verifies current password and updates `scrypt` hash.

## Menu & Inventory (`/api/menu`)
- `GET /api/menu` — Public (active items; `?includeInactive=true` for Staff/Admin). Returns items joined with `inventory` (`stockQuantity`, `reservedQuantity`, `availableQuantity`, `version`).
- `GET /api/menu/categories` — Public. Lists categories.
- `POST /api/menu/categories` — Staff/Admin + CSRF. Creates a category.
- `GET /api/menu/:id` — Public. Returns single item + inventory.
- `POST /api/menu` — Staff/Admin + CSRF. Creates food item + initial inventory.
- `PUT /api/menu/:id` — Staff/Admin + CSRF. Updates item details, price, or availability.
- `POST /api/menu/:id/stock` — Staff/Admin + CSRF. Adjusts stock with optimistic concurrency (`expectedVersion`) and logs `inventory_movements`.
- `GET /api/menu/inventory/movements` — Staff/Admin. Lists recent inventory movements.

## Orders & Workflow (`/api/orders`)
- `GET /api/orders` — Auth. Students/Faculty see their own orders; Staff/Admin see all orders.
- `GET /api/orders/:id` — Auth. Owner or Staff/Admin.
- `POST /api/orders` — Auth + CSRF. Accepts `{ items: [{ foodId, quantity }], pickupTimeSlot? }` and `Idempotency-Key` header. Reserves stock atomically, calculates totals server-side, creates `Booked` order + `ArrivalToken`.
- `POST /api/orders/:id/cancel` — Auth (Owner or Staff/Admin) + CSRF. Permitted ONLY when `status === 'Booked'`; releases reserved stock.
- `POST /api/orders/verify-arrival` (or `/:id/verify-arrival`) — Staff/Admin + CSRF. Verifies single-use `ARR-...` token; transitions `Booked` → `Arrived`.
- `POST /api/orders/:id/prepare` — Staff/Admin + CSRF. Requires `Arrived`; transitions `Arrived` → `Preparing`.
- `POST /api/orders/:id/ready` — Staff/Admin + CSRF. Requires `Preparing`; transitions `Preparing` → `Ready` and issues single-use `COL-...` token.
- `POST /api/orders/verify-collection` (or `/:id/verify-collection`) — Staff/Admin + CSRF. Verifies `COL-...` token; deducts stock, releases reservation, transitions `Ready` → `Collected`.

## Payments — Razorpay (`/api/payments`)
- `GET /api/payments/status` — Public. Returns `{ status: 'ACTIVE' | 'DISABLED', provider: 'RAZORPAY', keyId, currency, message }` (never exposes `keySecret` or `webhookSecret`).
- `POST /api/payments/razorpay/create-order` — Auth + CSRF. Takes `{ orderId }`, validates ownership and `Booked` status, creates a Razorpay Order (`amount` computed server-side in paise from `orders.total_amount`), and records it in `payments`.
- `POST /api/payments/razorpay/verify` — Auth + CSRF. Takes `{ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }`, verifies HMAC-SHA256 signature, and updates `orders.payment_status = 'PAID'` and `payments.status = 'CAPTURED'`.
- `POST /api/payments/razorpay/webhook` — Public (raw JSON body). Verifies `X-Razorpay-Signature` via `RAZORPAY_WEBHOOK_SECRET` and handles `payment.captured`, `payment.failed`, and `refund.processed` idempotently.

## Admin & User Management (`/api/users`, `/api/admin`)
- `GET /api/users` — Admin + CSRF. Lists all users (excluding `password_hash`).
- `POST /api/users` — Admin + CSRF. Creates staff/admin/faculty/student account.
- `PATCH /api/users/:id/status` — Admin + CSRF. Activates or suspends user (revokes active sessions on suspension).
- `GET /api/admin/dashboard` — Admin. Returns live DB aggregations for orders, inventory, users, and integration status.
- `GET /api/admin/audit-logs` — Admin. Returns `audit_logs` records.
