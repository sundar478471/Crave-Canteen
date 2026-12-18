# Crave Canteen — Production Readiness Checklist

| Category | Check | Status | Evidence / Notes |
| --- | --- | --- | --- |
| **Git** | `backup/original-main` preserved at `1107ab0` | **PASS** | `git branch -v` |
| **Backend** | TypeScript (`tsc --noEmit`) | **PASS** | `TYPECHECK_EXIT=0` |
| **Backend** | Unit & security suite (`npm test`) | **PASS** | 18/18 passed |
| **Backend** | Full HTTP, Auth, CSRF, RBAC, Concurrency, State Machine (`full-e2e-suite.ts`) | **PASS** | 43/43 passed |
| **Database** | Foreign keys, WAL, `CHECK` constraints, restart persistence | **PASS** | Verified in `database.ts` & E2E |
| **Frontend** | Production build (`vite build`) & secret scan | **PASS** | `BUILD_EXIT=0`, `firebase` chunk `0.00 kB`, 0 secrets |
| **Frontend** | Zero active `apiClient.ts` / Firestore imports | **PASS** | Verified across `src/` |
| **Frontend** | Live Chrome browser UI, console & responsive walkthrough | **NOT VERIFIED** | Chrome DevTools MCP unavailable |
| **Docker** | `Dockerfile` (Node 24), `docker-compose.yml` (volume), `.dockerignore` | **PASS** | Updated & reviewed |
| **Docker** | `docker compose build` & container restart persistence | **NOT VERIFIED** | `docker` CLI not installed on host |
| **Payments / WhatsApp** | `PaymentAdapter` & `WhatsappService` | **NOT APPLICABLE** | Explicitly `NOT_INTEGRATED` |
| **Firebase** | Hardened `firestore.rules` deployed remotely | **NOT VERIFIED** | `--dry-run` returned `403` |
