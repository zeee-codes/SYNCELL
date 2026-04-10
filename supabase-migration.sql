CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users table (role registry)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'doctor', 'lab', 'patient')),
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relation TEXT,
  age INTEGER,
  gender TEXT,
  share_token UUID NOT NULL DEFAULT gen_random_uuid(),
  is_share_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS relation TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS share_token UUID DEFAULT gen_random_uuid();
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_share_enabled BOOLEAN NOT NULL DEFAULT TRUE;
UPDATE profiles SET share_token = gen_random_uuid() WHERE share_token IS NULL;
ALTER TABLE profiles ALTER COLUMN share_token SET NOT NULL;

-- Legacy records table (kept for existing profile timelines)
CREATE TABLE IF NOT EXISTS records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  date DATE NOT NULL,
  file_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- New reports table
CREATE TABLE IF NOT EXISTS reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  extracted_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- New timeline events table
CREATE TABLE IF NOT EXISTS timeline_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  related_report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  related_note_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Doctor notes table
CREATE TABLE IF NOT EXISTS doctor_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  doctor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_timeline_related_note'
  ) THEN
    ALTER TABLE timeline_events
      ADD CONSTRAINT fk_timeline_related_note
      FOREIGN KEY (related_note_id) REFERENCES doctor_notes(id) ON DELETE SET NULL;
  END IF;
END;
$$;

-- =========================================================
-- Syncell backend workflow rebuild (user/doctor connections)
-- =========================================================

-- Support new role model while preserving legacy values
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('user', 'doctor', 'lab', 'patient'));

UPDATE users SET role = 'user' WHERE role = 'patient';

-- Existing `profiles` table is treated as patient_profiles.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS dob DATE;

CREATE TABLE IF NOT EXISTS doctors (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctor_patient_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  patient_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  connection_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medical_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_role TEXT NOT NULL CHECK (creator_role IN ('user', 'doctor')),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES medical_events(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_dob ON profiles(dob);
CREATE INDEX IF NOT EXISTS idx_doctors_email ON doctors(email);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_connections_doctor_id ON doctor_patient_connections(doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_connections_profile_id ON doctor_patient_connections(patient_profile_id);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_connections_status ON doctor_patient_connections(status);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_connections_code ON doctor_patient_connections(connection_code);
CREATE INDEX IF NOT EXISTS idx_medical_events_profile_id ON medical_events(patient_profile_id);
CREATE INDEX IF NOT EXISTS idx_medical_events_event_date ON medical_events(event_date DESC);
CREATE INDEX IF NOT EXISTS idx_medical_events_created_by ON medical_events(created_by);
CREATE INDEX IF NOT EXISTS idx_attachments_event_id ON attachments(event_id);

ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_patient_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Doctor can read own profile" ON doctors;
DROP POLICY IF EXISTS "Doctor can insert own profile" ON doctors;
DROP POLICY IF EXISTS "Doctor can update own profile" ON doctors;

CREATE POLICY "Doctor can read own profile"
  ON doctors FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Doctor can insert own profile"
  ON doctors FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "Doctor can update own profile"
  ON doctors FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Owner and doctor can read connections" ON doctor_patient_connections;
DROP POLICY IF EXISTS "Owner can create pending connection" ON doctor_patient_connections;
DROP POLICY IF EXISTS "Doctor can accept pending connection" ON doctor_patient_connections;

CREATE POLICY "Owner and doctor can read connections"
  ON doctor_patient_connections FOR SELECT
  USING (
    doctor_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = patient_profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Owner can create pending connection"
  ON doctor_patient_connections FOR INSERT
  WITH CHECK (
    status = 'pending'
    AND doctor_id IS NULL
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = patient_profile_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Doctor can accept pending connection"
  ON doctor_patient_connections FOR UPDATE
  USING (
    status = 'pending'
    AND doctor_id IS NULL
  )
  WITH CHECK (
    status = 'accepted'
    AND doctor_id = auth.uid()
  );

DROP POLICY IF EXISTS "Owner and connected doctor can read medical events" ON medical_events;
DROP POLICY IF EXISTS "Owner and connected doctor can insert medical events" ON medical_events;

CREATE POLICY "Owner and connected doctor can read medical events"
  ON medical_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = patient_profile_id
        AND p.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM doctor_patient_connections c
      WHERE c.patient_profile_id = patient_profile_id
        AND c.doctor_id = auth.uid()
        AND c.status = 'accepted'
    )
  );

CREATE POLICY "Owner and connected doctor can insert medical events"
  ON medical_events FOR INSERT
  WITH CHECK (
    (
      creator_role = 'user'
      AND created_by = auth.uid()
      AND EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = patient_profile_id
          AND p.user_id = auth.uid()
      )
    )
    OR (
      creator_role = 'doctor'
      AND created_by = auth.uid()
      AND EXISTS (
        SELECT 1 FROM doctor_patient_connections c
        WHERE c.patient_profile_id = patient_profile_id
          AND c.doctor_id = auth.uid()
          AND c.status = 'accepted'
      )
    )
  );

DROP POLICY IF EXISTS "Owner and connected doctor can read attachments" ON attachments;
DROP POLICY IF EXISTS "Event creator can insert attachments" ON attachments;

CREATE POLICY "Owner and connected doctor can read attachments"
  ON attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM medical_events e
      JOIN profiles p ON p.id = e.patient_profile_id
      WHERE e.id = event_id
        AND (
          p.user_id = auth.uid()
          OR EXISTS (
            SELECT 1
            FROM doctor_patient_connections c
            WHERE c.patient_profile_id = e.patient_profile_id
              AND c.doctor_id = auth.uid()
              AND c.status = 'accepted'
          )
        )
    )
  );

CREATE POLICY "Event creator can insert attachments"
  ON attachments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM medical_events e
      WHERE e.id = event_id
        AND e.created_by = auth.uid()
    )
  );

-- Include rebuilt tables in realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'doctor_patient_connections'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.doctor_patient_connections;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'medical_events'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.medical_events;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'attachments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.attachments;
  END IF;
END;
$$;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_share_token ON profiles(share_token);
CREATE INDEX IF NOT EXISTS idx_records_profile_id ON records(profile_id);
CREATE INDEX IF NOT EXISTS idx_records_created_at ON records(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_patient_id ON reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_reports_uploaded_by ON reports(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_timeline_events_patient_id ON timeline_events(patient_id);
CREATE INDEX IF NOT EXISTS idx_timeline_events_created_at ON timeline_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_timeline_events_date ON timeline_events(date DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_notes_patient_id ON doctor_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_doctor_notes_doctor_id ON doctor_notes(doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_notes_created_at ON doctor_notes(created_at DESC);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE records ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_notes ENABLE ROW LEVEL SECURITY;

-- Reset existing policies to keep migration idempotent
DROP POLICY IF EXISTS "Users can read own user row" ON users;
DROP POLICY IF EXISTS "Users can insert own user row" ON users;
DROP POLICY IF EXISTS "Users can update own user row" ON users;
DROP POLICY IF EXISTS "Staff can read all users" ON users;

DROP POLICY IF EXISTS "Users can view own profiles" ON profiles;
DROP POLICY IF EXISTS "Users can create own profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profiles" ON profiles;
DROP POLICY IF EXISTS "Users can delete own profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own records" ON records;
DROP POLICY IF EXISTS "Users can create own records" ON records;
DROP POLICY IF EXISTS "Users can update own records" ON records;
DROP POLICY IF EXISTS "Users can delete own records" ON records;

DROP POLICY IF EXISTS "Patient can read own reports" ON reports;
DROP POLICY IF EXISTS "Staff can read reports" ON reports;
DROP POLICY IF EXISTS "Uploader can insert reports" ON reports;
DROP POLICY IF EXISTS "Patient and staff can read timeline events" ON timeline_events;
DROP POLICY IF EXISTS "Patient and staff can insert timeline events" ON timeline_events;
DROP POLICY IF EXISTS "Patient and staff can read doctor notes" ON doctor_notes;
DROP POLICY IF EXISTS "Doctors can create notes" ON doctor_notes;

-- users policies
CREATE POLICY "Users can read own user row"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own user row"
  ON users FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own user row"
  ON users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Staff can read all users"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role IN ('doctor', 'lab')
    )
  );

-- profiles policies
CREATE POLICY "Users can view own profiles"
  ON profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own profiles"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profiles"
  ON profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own profiles"
  ON profiles FOR DELETE
  USING (auth.uid() = user_id);

-- records policies (legacy timeline)
CREATE POLICY "Users can view own records"
  ON records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = records.profile_id
      AND profiles.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create own records"
  ON records FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = records.profile_id
      AND profiles.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own records"
  ON records FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = records.profile_id
      AND profiles.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own records"
  ON records FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = records.profile_id
      AND profiles.user_id = auth.uid()
    )
  );

-- reports policies
CREATE POLICY "Patient can read own reports"
  ON reports FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "Staff can read reports"
  ON reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role IN ('doctor', 'lab')
    )
  );

CREATE POLICY "Uploader can insert reports"
  ON reports FOR INSERT
  WITH CHECK (uploaded_by = auth.uid());

-- timeline events policies
CREATE POLICY "Patient and staff can read timeline events"
  ON timeline_events FOR SELECT
  USING (
    patient_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role IN ('doctor', 'lab')
    )
  );

CREATE POLICY "Patient and staff can insert timeline events"
  ON timeline_events FOR INSERT
  WITH CHECK (
    patient_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role IN ('doctor', 'lab')
    )
  );

-- doctor notes policies
CREATE POLICY "Patient and staff can read doctor notes"
  ON doctor_notes FOR SELECT
  USING (
    patient_id = auth.uid()
    OR doctor_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role = 'lab'
    )
  );

CREATE POLICY "Doctors can create notes"
  ON doctor_notes FOR INSERT
  WITH CHECK (
    doctor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM users self
      WHERE self.id = auth.uid()
      AND self.role = 'doctor'
    )
  );

-- Storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('records', 'records', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;

CREATE POLICY "Users can upload own files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'records' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'records');

CREATE POLICY "Users can delete own files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'records' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Auto-create patient profile for new auth users
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (NEW.id, COALESCE(NEW.email, ''), COALESCE((NEW.raw_user_meta_data->>'role'), 'user'))
  ON CONFLICT (id) DO NOTHING;

  IF COALESCE((NEW.raw_user_meta_data->>'role'), 'user') IN ('user', 'patient') THEN
    INSERT INTO public.profiles (user_id, name, relation)
    VALUES (NEW.id, COALESCE(split_part(NEW.email, '@', 1), 'My Profile'), 'self')
    ON CONFLICT DO NOTHING;
  ELSIF COALESCE((NEW.raw_user_meta_data->>'role'), 'user') = 'doctor' THEN
    IF to_regclass('public.doctors') IS NOT NULL THEN
      EXECUTE
        'INSERT INTO public.doctors (id, name, email)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING'
      USING NEW.id, COALESCE(split_part(NEW.email, '@', 1), 'Doctor'), NEW.email;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Secure public timeline via share token
CREATE OR REPLACE FUNCTION public.get_shared_timeline(p_share_token TEXT)
RETURNS TABLE (
  record_id UUID,
  profile_id UUID,
  title TEXT,
  type TEXT,
  date DATE,
  file_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ,
  profile_name TEXT,
  profile_relation TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id AS record_id,
    r.profile_id,
    r.title,
    r.type,
    r.date,
    r.file_url,
    r.notes,
    r.created_at,
    p.name AS profile_name,
    p.relation AS profile_relation
  FROM records r
  INNER JOIN profiles p ON p.id = r.profile_id
  WHERE p.share_token::text = p_share_token
    AND p.is_share_enabled = TRUE
  ORDER BY r.date DESC;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_timeline(TEXT) TO anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;

CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- Realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'records'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.records;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'reports'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'timeline_events'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.timeline_events;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'doctor_notes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.doctor_notes;
  END IF;
END;
$$;
