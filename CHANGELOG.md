# Changelog

## 0.2.1 - Architecture Cleanup

### Changed
- Consolidated reusable feature components under `components/features` and removed root-level component sprawl.
- Removed unused `components/AppShell.tsx`.
- Standardized feature imports across App Router pages and layout.
- Unified domain typing to `types/domain.ts` and removed the duplicate `lib/types.ts` definitions.

## 0.2.0 - Role-Based Production Hardening

### Added
- Role-based auth flows and routes:
  - `/login/patient`, `/login/doctor`, `/login/lab`
  - `/signup/patient`, `/signup/doctor`, `/signup/lab`
- Role-protected route gate via `proxy.ts`.
- New service modules:
  - `services/reportService.ts`
  - `services/doctorService.ts`
  - `services/labService.ts`
  - `services/aiService.ts`
- New APIs:
  - `/api/auth/bootstrap`
  - `/api/auth/me`
  - `/api/doctor/patients`
  - `/api/doctor/notes`
  - `/api/lab/patients`
  - `/api/lab/reports`
  - `/api/patients/[id]/timeline`
  - `/api/reports`
  - `/api/ai`
- Doctor workspace (`/doctor`) and lab workspace (`/lab`).
- Floating AI chatbot component.
- Supabase SQL expansion for:
  - `users`
  - `reports`
  - `timeline_events`
  - `doctor_notes`
  - role-aware RLS
  - realtime publication updates
  - secure share-token timeline RPC

### Changed
- Removed direct Supabase usage from React components; moved access into services/hooks.
- Upgraded timeline routing to support authenticated profile reads and token-based public sharing.
- Upgraded auth service to role-aware sign-in/sign-up and cookie synchronization.
- Updated `.env.local.example` with Gemini settings.

### Fixed
- Startup collision handling validated (`npm run dev` runnable after resolving stale process).
- Eliminated remaining raw fetch usage in UI layer.
- Resolved stale/manual timeline refresh behavior for doctor/lab timeline streams.
- Hardened pagination against invalid query values (`NaN` guards).

## 0.1.1 - Reliability and Performance Upgrade

### Added
- `lib/safeFetch.ts` for resilient API calls (retry, timeout, structured failures).
- Global error boundaries: `app/error.tsx` and `app/global-error.tsx`.
- Realtime timeline sync on profile page using Supabase `postgres_changes`.
- SQL indexes for profile/record query hot paths.

### Changed
- Replaced raw `fetch` usage in key flows with `safeFetch`/`safeAuthFetch` wrappers.
- Hardened upload flow with timeout and retry behavior.
- Improved API route logging for timeline route failures.

### Fixed
- Reduced user-facing “fetch failed” style errors by mapping to stable UI messages.
- Eliminated timeline manual-refresh dependency in primary profile workflow.
- Improved resilience during temporary network instability and expired sessions.
