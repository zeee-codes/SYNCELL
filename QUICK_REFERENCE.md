# Syncell - Quick Reference

## 🚀 Commands

```bash
# Development
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Build for production
npm run start            # Run production build
npm run lint             # Run ESLint

# First time setup
npm install              # Install dependencies
# Create .env.local with Supabase credentials
# Run supabase-migration.sql in Supabase dashboard
```

## 📂 File Locations

| File | Purpose |
|------|---------|
| `services/authService.ts` | Authentication logic |
| `services/profileService.ts` | Profile CRUD |
| `services/recordService.ts` | Record CRUD |
| `services/uploadService.ts` | File uploads |
| `services/timelineService.ts` | Timeline data |
| `lib/supabaseClient.ts` | Database client |
| `lib/types.ts` | TypeScript interfaces |
| `app/api/*/route.ts` | API endpoints |
| `.env.local` | Environment variables (create this) |
| `supabase-migration.sql` | Database schema |

## 🔌 API Endpoints

### Profiles
```bash
GET  /api/profiles           # List user's profiles
POST /api/profiles           # Create profile
  Body: { name, relation }
```

### Records
```bash
GET  /api/records?profile_id=X  # Get records for profile
POST /api/records               # Create record
  Body: { profile_id, title, type, date, file_url, notes }
```

### Upload
```bash
POST /api/upload             # Upload file
  Content-Type: multipart/form-data
  Body: { file }
```

### Timeline
```bash
GET  /api/timeline/[id]      # Get timeline for profile
```

## 🗄️ Database Tables

### profiles
- `id` (uuid)
- `user_id` (uuid) → references auth.users
- `name` (text)
- `relation` (text)
- `created_at` (timestamp)

### records
- `id` (uuid)
- `profile_id` (uuid) → references profiles
- `title` (text)
- `type` (text)
- `date` (date)
- `file_url` (text)
- `notes` (text, nullable)
- `created_at` (timestamp)

## 🔐 Environment Variables

Required in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Get these from: Supabase Dashboard → Settings → API

## 🛠️ Service Functions

### Auth
```typescript
signUp(email, password)
signIn(email, password)
signOut()
getCurrentUser()
getSession()
```

### Profiles
```typescript
getProfiles(userId)
getProfileById(profileId)
createProfile(userId, name, relation)
deleteProfile(profileId)
```

### Records
```typescript
getRecordsByProfile(profileId)
createRecord({ profile_id, title, type, date, file_url, notes })
updateRecord(recordId, updates)
deleteRecord(recordId)
```

### Upload
```typescript
uploadFile(file, userId)          // Returns file URL
deleteFile(fileUrl)
```

### Timeline
```typescript
getTimeline(profileId)             // Returns TimelineItem[]
getAllTimelinesForUser(userId)
```

## 📊 TypeScript Types

```typescript
interface Profile {
  id: string;
  user_id: string;
  name: string;
  relation: string;
  created_at: string;
}

interface Record {
  id: string;
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url: string;
  notes?: string;
  created_at: string;
}

interface TimelineItem {
  record: Record;
  profile: Profile;
}
```

## 🎨 UI Components (To Build)

```typescript
// Example usage of services in components:

// In a React component:
import { getProfiles } from '@/services/profileService';

const profiles = await getProfiles(userId);

// In an API route:
import { createRecord } from '@/services/recordService';

const record = await createRecord({...data});
```

## 🔄 Typical Workflows

### 1. User Sign Up/Login
```
UI → authService.signUp() → Supabase Auth
```

### 2. Create Profile
```
UI → POST /api/profiles → profileService.createProfile() → DB
```

### 3. Upload & Create Record
```
1. UI → POST /api/upload → uploadService.uploadFile() → Storage
2. Get file_url from response
3. UI → POST /api/records → recordService.createRecord() → DB
```

### 4. View Timeline
```
UI → GET /api/timeline/[id] → timelineService.getTimeline() → DB
```

## 📝 Next Steps for UI

1. Create auth pages (`/app/login`, `/app/signup`)
2. Build dashboard to list profiles
3. Create upload form component
4. Build timeline view component
5. Add share page (`/app/share/[id]`)
6. Connect all to existing APIs

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| Build errors | Run `npm run build` to check TypeScript |
| "Module not found" | Run `npm install` |
| Supabase errors | Check `.env.local` credentials |
| API 401 errors | Check authentication is working |
| Upload fails | Verify storage bucket exists |
| RLS errors | Check migration ran successfully |

## 📚 Documentation

- **README.md** - Project overview
- **SETUP.md** - Step-by-step setup guide
- **SYNCELL_LEARNING.md** - Architecture patterns
- **PROJECT_STATUS.md** - What's built vs what's pending
- **QUICK_REFERENCE.md** - This file

---

**Built by**: Senior Full-Stack Engineer  
**Status**: Backend ✅ | Frontend 🚧
