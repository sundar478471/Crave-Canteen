# Crave Canteen — Known Limitations

1. **Payment Gateway (`NOT_INTEGRATED`)**: No real payment processor (Razorpay, Stripe, UPI gateway) is integrated. `CartView.tsx`, `CartDrawer.tsx`, `OrderSuccessModal.tsx`, and `AddMoneyModal.tsx` explicitly display `NOT_INTEGRATED` and refuse to simulate payments or wallet top-ups.
2. **WhatsApp Notifications (`NOT_INTEGRATED`)**: `WhatsappService` explicitly returns `NOT_INTEGRATED`.
3. **Camera QR Scanning (`DISABLED`)**: In `StaffPortal.tsx`, arrival and collection verification use manual single-use token entry (`ARR-...`, `COL-...`) rather than live camera QR decoding.
4. **Docker Not Executed on Local Host**: `docker` CLI is not installed on this Windows host, so Docker image build and container restart persistence are **NOT VERIFIED** locally (though `Dockerfile`, `docker-compose.yml`, and `.dockerignore` have been updated for Node 24 and persistent volume storage).
5. **Live Chrome Browser Walkthrough Not Executed**: Chrome DevTools MCP could not attach (`Could not find DevToolsActivePort`), so live DOM rendering, console errors, and responsive viewport checks in Chrome are **NOT VERIFIED**.
6. **Legacy Unused Files**: Unused legacy views (`FoodItemManagementView.tsx`, `UserManagementView.tsx`), `src/services/api/apiClient.ts`, `frontend/`, `server/`, and root-level legacy files remain on disk for reference but are **not** imported by the active `src/` application bundle.
7. **Firebase Rules Remote Verification**: `firebase-tools deploy --only firestore:rules --dry-run` returned `HTTP 403` in this environment.
