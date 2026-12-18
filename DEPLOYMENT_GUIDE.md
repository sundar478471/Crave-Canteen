# Crave Canteen — Deployment Guide

## 1. Environment Variables
Configure the following in `.env` or your container orchestrator (never commit `.env` or `firebase-service-account.json`):

- `NODE_ENV=production`
- `PORT=3000`
- `APP_URL=https://your-domain.example`
- `ALLOWED_ORIGINS=https://your-domain.example`
- `DATABASE_PATH=/app/database/cravecanteen.db` (persistent volume)
- `SESSION_SECRET=<64-char-hex-random-secret>`
- `VOUCHER_SECRET=<64-char-hex-random-secret>`
- `SESSION_TTL_HOURS=24`
- `TOKEN_TTL_MINUTES=15`
- `SEED_DEFAULT_PASSWORD=<strong-initial-password>` (rotate all seeded accounts immediately after first login)
- Razorpay Payment Gateway: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_CURRENCY=INR`
- Optional SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`

## 2. Docker Deployment (Node.js 24 + Persistent SQLite Volume)
[infrastructure/docker/Dockerfile](file:///d:/cravecanteen---smart-canteen-hub/infrastructure/docker/Dockerfile) uses `node:24-alpine` (compatible with `node:sqlite`), excludes secrets via `.dockerignore`, runs as non-root user `node`, and includes a `/api/health` `HEALTHCHECK`.
[infrastructure/docker/docker-compose.yml](file:///d:/cravecanteen---smart-canteen-hub/infrastructure/docker/docker-compose.yml) mounts the named volume `cravecanteen_db:/app/database` and requires `SESSION_SECRET` and `VOUCHER_SECRET`.

```bash
export SESSION_SECRET=$(openssl rand -hex 32)
export VOUCHER_SECRET=$(openssl rand -hex 32)
docker compose -f infrastructure/docker/docker-compose.yml up -d --build
```

## 3. Direct Node.js 24+ Deployment
```bash
npm ci
npm run typecheck
npm run build
npm start
```

## 4. Firebase (Optional / Retired for Core Flows)
Core authentication, menu, inventory, ordering, tokens, and audit logs use SQLite exclusively. If you still host static assets or legacy Firestore data on Firebase, deploy the hardened rules from an authenticated Firebase project-owner session:
```bash
firebase deploy --only firestore:rules
```

## 5. Staging & Rollback
- Original baseline is preserved on Git branch `backup/original-main` (`1107ab0`).
- Verify `GET /api/health`, HTTPS `Secure` cookies, and SQLite backup/restore on staging before promoting to production.
- Do **not** deploy the stateful backend to Vercel static hosting (`vercel.json`), which lacks persistent SQLite disk storage.
