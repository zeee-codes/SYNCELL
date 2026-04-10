# Syncell Learning

## Architecture Patterns

### Mobile-First Architecture
- **Separation of Concerns**: Business logic (services) separate from UI (components)
- **API-First Design**: All functionality exposed via REST APIs
- **Reusability**: Services can be called from web app or future mobile app

### Folder Structure
```
/app                 → Next.js routes (UI + API endpoints)
/services            → Business logic (reusable across platforms)
/lib                 → Utilities and client wrappers
/components/ui       → Reusable UI primitives
/components/features → Product features and composite UI blocks
/types               → Shared domain types
```

### Service Layer Pattern
- Each domain has its own service file
- Services contain pure business logic
- Services interact with Supabase client
- No UI dependencies

### API Route Design
- Authentication check at route level
- Authorization (user owns resource)
- Input validation
- Error handling with proper status codes

## Technologies

### Supabase
- **Auth**: Built-in authentication with JWT
- **Postgres**: Relational database with RLS (Row Level Security)
- **Storage**: File storage with access control
- **Real-time**: (Future) Live updates capability

### Next.js App Router
- **Server Components**: Default server-side rendering
- **API Routes**: Backend endpoints in `/app/api`
- **File-based Routing**: Convention over configuration

### TypeScript
- Type safety across the stack
- Interfaces for data models
- Better developer experience

## Security

### Row Level Security (RLS)
- Database-level access control
- Users can only access their own data
- Policies enforce authorization rules

### File Storage Security
- Files organized by user_id
- Storage policies restrict access
- Public URLs but controlled upload/delete

## Data Flow

### Upload Flow
1. User uploads file via form
2. API route validates auth
3. Service uploads to Supabase Storage
4. Returns public URL
5. URL stored in records table

### Timeline Flow
1. Service fetches records for profile
2. Joins with profile data
3. Sorts by date (descending)
4. Returns structured timeline items

### Sharing Flow
1. Public route `/share/[profile_id]`
2. Fetches timeline via service
3. Read-only view (no auth required)

## Frontend UI Implementation

### Auth Pages
- **Client Components**: Use 'use client' for interactive forms
- **Supabase Auth**: `signInWithPassword` and `signUp` methods
- **Auto-redirect**: Check auth on mount, redirect to dashboard or login
- **Form State**: Loading, error, and success states
- **Navigation**: Links between login/signup pages

### Dashboard
- **Protected Route**: Check auth on mount
- **API Integration**: Fetch from `/api/profiles`
- **Profile Grid**: Responsive card layout with Tailwind
- **Loading States**: Show loading spinner while fetching
- **Empty State**: Encourage profile creation

### Profile Page with Timeline
- **Dynamic Route**: `[id]` folder for profile ID param
- **Timeline Display**: Reverse chronological order
- **Type Icons**: Visual indicators (🧪 lab, 👨‍⚕️ doctor, 💊 meds)
- **Inline Upload**: Toggle form visibility
- **File Upload**: FormData API for multipart uploads
- **Record Creation**: POST to `/api/records` with file URL

### Upload Form
- **Multi-field Form**: Title, type, date, notes, file
- **File Input**: Handle file selection and upload
- **Sequential API Calls**: Upload file first, then create record
- **Error Handling**: Show errors inline
- **Success Callback**: Refresh timeline and close form

### Share Page
- **Public Access**: No auth required
- **Read-only View**: Same timeline display, no upload button
- **Clean Design**: Minimal branding
- **Direct API Access**: Fetch timeline without auth check

### UI/UX Patterns
- **Mobile-first**: Responsive design with Tailwind
- **Loading States**: Consistent "Loading..." message
- **Error States**: Red background alerts
- **Hover Effects**: Interactive feedback
- **Shadow Depth**: Cards with hover shadow increase
- **Color Scheme**: Blue primary, gray neutrals
- **Typography**: Clear hierarchy with font sizes

### Integration Patterns
- **API Fetch**: Standard fetch() with error handling
- **Type Safety**: Import domain models from `/types/domain`
- **Router Navigation**: `useRouter` for programmatic navigation
- **Params Access**: `useParams` for dynamic route params
- **State Management**: Local useState for component state

## Premium UI System Decisions

- **Theme-ready tokens**: Central light/dark tokens in `app/globals.css` with high-contrast text defaults.
- **Glassmorphism usage**: Light blur + translucent surfaces only on cards/modals to keep readability high.
- **Reusable primitives**: Introduced shadcn-style UI primitives (`Button`, `Input`, `Card`, `Dialog`) for consistency.
- **Visual hierarchy**: Rounded corners, soft borders, strong typography, and constrained content widths.

## Animation Usage

- **Library**: `framer-motion` powers page blocks, card hover, modal transitions, and timeline entries.
- **Timing**: Primary animation durations stay between `0.2s` and `0.4s`.
- **Principle**: Motion is used to reinforce spatial context (entry/order/state), never to distract.
- **Examples**:
  - Hero background blobs with subtle looping motion
  - Profile cards with gentle lift on hover
  - Timeline and flow nodes with staggered entry
  - Upload container with drag feedback scale

## UX Improvements Implemented

- **Landing-first product flow**: `/` is now a product page with hero, feature story, steps, and CTA.
- **Auth readability upgrade**: Login/signup use high-contrast glass cards and clearer input focus states.
- **Dashboard productivity**: Add-profile modal removes context switching and speeds setup.
- **Dual profile visualization**: `/profile/[id]` supports **Timeline View** and **Flow View**.
- **Upload experience**: Drag-and-drop, upload progress, and success/error feedback.
- **Share mode clarity**: `/share/[id]` is distraction-free and doctor-friendly.
- **Monetization readiness**: `/pricing` added with free/pro plan UI and feature comparison table.

## Reliability + Performance Optimizations (Latest)

### What caused fetch failures
- API calls were relying on raw `fetch()` and ad-hoc error handling.
- Session-expired states could bubble up as inconsistent request errors.
- Some user flows had repeated request patterns without shared retry/timeout behavior.

### What fixed it
- Added `lib/safeFetch.ts`:
  - retry with backoff
  - 5s timeout guard
  - structured return object (`ok`, `data`, `error`) instead of raw throws
- Added `safeAuthFetchJson()` and `getAccessTokenSafe()` in `lib/authFetch.ts`.
- Migrated profile/timeline/share/upload client flows to safe fetch wrappers.
- Added global error boundaries (`app/error.tsx`, `app/global-error.tsx`) to prevent blank screens.

### Realtime + database learnings
- Added `records` table to `supabase_realtime` publication to support live timeline sync.
- Added indexes for `profiles.user_id`, `records.profile_id`, and `created_at` sort paths.
- Realtime subscriptions need debounce to avoid request storms when multiple DB events land quickly.

### Mistakes corrected
- Avoided leaking low-level network messages to UI.
- Replaced “single-shot” upload behavior with retry-aware upload flow.
- Consolidated unstable fetch logic into shared primitives to reduce drift across pages.

## Role-Based Platform Upgrade (Current)

### Auth model
- Added explicit three-role identity model: `patient`, `doctor`, `lab`.
- Role is persisted in:
  - Supabase auth metadata
  - `users` table (source of truth for authorization checks)
- Route protection moved to Next.js `proxy.ts` (replacing deprecated middleware usage).

### Service-layer enforcement
- UI now delegates all data operations through services:
  - `authService`
  - `timelineService`
  - `reportService`
  - `doctorService`
  - `labService`
  - `aiService`
- This removed direct Supabase client coupling from React components.

### Timeline architecture
- Legacy profile timeline (`records`) is preserved for compatibility.
- Role-based timeline (`timeline_events`) powers doctor/lab workflows.
- Realtime subscriptions now watch:
  - `reports`
  - `timeline_events`
  - `doctor_notes`

### Secure sharing changes
- Share URLs now rely on profile `share_token` instead of direct profile identifiers.
- Public timeline read path moved into SQL RPC (`get_shared_timeline`) to avoid broad public table policies.

### AI integration learnings
- Gemini access is centralized in backend service (`services/aiService.ts`).
- Retry + timeout handling is required to avoid hanging UI and uncertain responses.
- Prompt framing differs by role:
  - patient: simplified explanation
  - doctor/lab: concise clinical/technical output

### Operational checklist learned
- `npm run lint` + `npm run build` must pass before runtime validation.
- If `npm run dev` fails due existing process, stop conflicting PID and restart.
- Keep `.env.local` secrets out of source; only expose placeholders in `.env.local.example`.
