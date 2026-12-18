# Crave Canteen — Deployment Blockers

Previously identified code blockers (Docker Node 20 base image, missing persistent SQLite volume, and active frontend `apiClient.ts` / Firebase imports) have been **resolved in code**.

Remaining verification & operational blockers before live production launch:

1. **Docker Build & Container Persistence Not Executed Locally (`NOT VERIFIED`)**:
   - `docker` CLI is not installed on this Windows host, so `docker compose -f infrastructure/docker/docker-compose.yml up -d --build` and container restart persistence must be verified on a Docker-enabled staging host.
2. **Live Chrome Browser UI & Responsive Walkthrough (`NOT VERIFIED`)**:
   - Chrome DevTools MCP could not attach (`DevToolsActivePort` missing). Run a live browser walkthrough on staging to verify console cleanliness, keyboard navigation, and mobile/tablet/desktop layouts.
3. **Production Environment Secrets & HTTPS Termination**:
   - Provision `SESSION_SECRET`, `VOUCHER_SECRET`, `SEED_DEFAULT_PASSWORD`, `APP_URL`, and `ALLOWED_ORIGINS` on the target host, rotate seeded account passwords, and terminate TLS/HTTPS at the reverse proxy.
4. **Firebase Rules (If Firebase Project Remains Active)**:
   - Run `firebase deploy --only firestore:rules` from an authenticated project-owner session if Firestore remains enabled on the project.
