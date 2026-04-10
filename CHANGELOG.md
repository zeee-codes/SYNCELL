# Changelog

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
