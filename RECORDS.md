# Syncell Engineering Records

## Performance fixes applied
- Introduced `lib/safeFetch.ts` with timeout + retry + structured errors.
- Migrated critical UI data flows to safe fetch wrappers (`dashboard`, `profile`, `share`, `upload`, `signup`).
- Added realtime timeline updates via Supabase channel subscription on `records`.
- Added SQL indexes for frequently filtered/sorted columns.

## Architecture decisions
- Standardized all network reliability behavior in shared libs (`safeFetch`, `authFetch`).
- Kept DB calls inside services/API routes; UI now consumes safe API contracts.
- Added app-level and global error boundaries to avoid blank-screen failure modes.

## System improvements
- Auth token handling for API calls is now consistently guarded with session-safe helpers.
- Upload path now supports retries and timeout handling for unstable networks.
- Timeline refresh is now event-driven (realtime) instead of manual-only refresh.
