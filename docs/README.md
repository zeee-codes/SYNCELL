# Syncell - Medical Timeline Platform

Transform scattered medical records into structured, shareable health timelines.

## 🚀 Features (MVP)

- ✅ User authentication
- ✅ Profile management (self, family members)
- ✅ Medical record upload (PDF/images)
- ✅ Chronological timeline view
- ✅ Shareable read-only links

## 🏗️ Architecture

**Mobile-first design** - All business logic is reusable across platforms.

```
/app          → Next.js routes & API endpoints
/services     → Reusable business logic
/lib          → Database client, types, utilities
/components   → UI components
```

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Backend**: Supabase (Auth, Postgres, Storage)
- **Deployment**: Vercel

## 📦 Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Run Database Migration

Execute `supabase-migration.sql` in your Supabase SQL Editor:

- Creates `profiles` and `records` tables
- Sets up Row Level Security policies
- Creates storage bucket for files

### 4. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📂 Project Structure

### Services (Business Logic)

- `authService.ts` - Authentication (sign in/up/out)
- `profileService.ts` - Profile CRUD operations
- `recordService.ts` - Medical record management
- `uploadService.ts` - File upload to Supabase Storage
- `timelineService.ts` - Timeline data aggregation

### API Routes

- `POST /api/profiles` - Create profile
- `GET /api/profiles` - List user profiles
- `POST /api/records` - Create medical record
- `GET /api/records?profile_id=X` - Get records for profile
- `POST /api/upload` - Upload file
- `GET /api/timeline/[id]` - Get timeline for profile

### Data Models

**Profile**
```typescript
{
  id: string
  user_id: string
  name: string
  relation: string
  created_at: string
}
```

**Record**
```typescript
{
  id: string
  profile_id: string
  title: string
  type: string
  date: string
  file_url: string
  notes?: string
  created_at: string
}
```

## 🔐 Security

- Row Level Security (RLS) enforces user isolation
- API routes validate authentication
- Files stored with user_id prefix
- Storage policies restrict access

## 🎯 Design Principles

1. **API-First**: All functionality exposed via clean APIs
2. **Separation of Concerns**: Business logic in services, UI in components
3. **Type Safety**: TypeScript interfaces for all data models
4. **Scalability**: Architecture supports future mobile app
5. **Simplicity**: MVP scope - no over-engineering

## 📱 Future Plans

- React Native mobile app (reusing services via API)
- AI-powered record extraction
- Multi-language support
- Export/download timeline

## 📄 License

Proprietary - Syncell Startup Project
