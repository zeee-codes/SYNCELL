# Database Setup Instructions

## IMPORTANT: Run this SQL in your Supabase Dashboard

1. Go to https://supabase.com/dashboard
2. Select your project: qqtxjeuhvrxihnkicnqo
3. Click "SQL Editor" in the left sidebar
4. Click "New Query"
5. Copy and paste the SQL from `supabase-migration.sql`
6. Click "Run" button

## What this creates:

- `profiles` table - stores user profiles
- `records` table - stores medical records
- Row Level Security (RLS) policies
- Storage bucket for file uploads
- Indexes for performance

## Verify Setup:

After running the SQL, check:
1. Table Editor → Should see `profiles` and `records` tables
2. Storage → Should see `records` bucket
3. Authentication → Should be enabled

## Test Connection:

Run the app and try:
1. Sign up with email/password
2. Create a profile
3. Upload a record

If you get errors, check the Supabase logs in the Dashboard.
