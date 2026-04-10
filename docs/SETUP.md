# Syncell Setup Guide

## Quick Start

### 1. Prerequisites
- Node.js 18+ installed
- Supabase account (free tier works)
- Code editor (VS Code recommended)

### 2. Clone & Install
```bash
cd syncell
npm install
```

### 3. Supabase Setup

#### Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create new project
3. Wait for project to initialize

#### Get API Credentials
1. Go to Project Settings → API
2. Copy:
   - `Project URL` → NEXT_PUBLIC_SUPABASE_URL
   - `anon/public key` → NEXT_PUBLIC_SUPABASE_ANON_KEY

#### Run Database Migration
1. Go to SQL Editor in Supabase Dashboard
2. Create new query
3. Paste contents of `supabase-migration.sql`
4. Run query (should create tables, policies, and storage bucket)

### 4. Environment Variables

Create `.env.local` in project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Verify Setup

✅ Check that:
- Dev server runs without errors
- You can access http://localhost:3000
- No TypeScript errors

## Next Steps

### Build Your First Feature

1. **Authentication** - Implement sign-up/login UI
2. **Profiles** - Create profile management page
3. **Upload** - Build file upload form
4. **Timeline** - Display records chronologically
5. **Share** - Create public share page

### Development Workflow

```bash
# Start dev server
npm run dev

# Type checking
npm run build

# Linting
npm run lint
```

## Troubleshooting

### "Module not found" errors
```bash
npm install
```

### Supabase connection errors
- Verify `.env.local` exists and has correct values
- Check Supabase project is active
- Ensure migration ran successfully

### TypeScript errors
```bash
npm run build
```

## Project Structure Overview

```
syncell/
├── app/                    # Next.js App Router
│   ├── api/               # API endpoints
│   │   ├── profiles/      # Profile CRUD
│   │   ├── records/       # Record CRUD
│   │   ├── upload/        # File upload
│   │   └── timeline/      # Timeline data
│   └── page.tsx           # Home page
├── services/              # Business logic
│   ├── authService.ts
│   ├── profileService.ts
│   ├── recordService.ts
│   ├── uploadService.ts
│   └── timelineService.ts
├── lib/                   # Utilities
│   ├── supabaseClient.ts  # DB client
│   └── types.ts           # TypeScript types
├── components/            # UI components
├── .env.local            # Environment variables (create this)
└── supabase-migration.sql # Database schema

```

## Architecture Notes

### Mobile-First Design
- All logic in `/services` is reusable
- APIs are platform-agnostic
- Future mobile app can use same backend

### Security
- Row Level Security (RLS) at database level
- Auth checked in API routes
- Files isolated by user_id

### Data Flow
1. UI → API Route
2. API Route → Service
3. Service → Supabase
4. Response back through layers

## Resources

- [Next.js Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- `SYNCELL_LEARNING.md` - Architecture concepts
