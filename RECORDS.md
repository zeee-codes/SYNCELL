# Syncell Engineering Records

## Performance fixes applied
- Replaced raw UI network calls with resilient wrappers (`safeFetchJson`, `safeAuthFetchJson`).
- Added retry + timeout behavior to API requests and upload pipeline.
- Added realtime subscriptions for patient timeline channels (`reports`, `timeline_events`, `doctor_notes`).
- Added pagination + index strategy on role and timeline-heavy tables.

## Architecture decisions
- Introduced role-aware app architecture:
  - patient (`/dashboard`)
  - doctor (`/doctor`)
  - lab (`/lab`)
- Consolidated feature components into `components/features` to enforce a consistent UI composition layer.
- Unified shared domain models in `types/domain.ts` (single source of truth for app/service/API typing).
- Added `proxy.ts` for route gating and role redirect behavior.
- Enforced service-layer ownership for data access:
  - `authService`
  - `timelineService`
  - `reportService`
  - `doctorService`
  - `labService`
  - `aiService`
- Added role auth routes:
  - `/login/[role]`
  - `/signup/[role]`
- Added AI assistant route and UI:
  - `/api/ai`
  - floating `AIChatbot`

## System improvements
- Session handling now syncs role cookies for proxy enforcement.
- Timeline UI now supports horizontal event visualization for doctor workflows.
- Share flow moved to secure token-based retrieval path via DB RPC (`get_shared_timeline`).
- Added role bootstrap API (`/api/auth/bootstrap`) so user role rows are consistently upserted.
