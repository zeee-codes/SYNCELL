import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ConnectedPatientSummary, DoctorPatientConnection, Profile } from '@/types/domain';

interface CreatePendingConnectionInput {
  ownerUserId: string;
  patientProfileId: string;
}

interface AcceptConnectionInput {
  doctorUserId: string;
  connectionCode: string;
  doctorEmail?: string | null;
}

const CONNECTION_CODE_LENGTH = 8;

function isMissingSchemaObject(error: unknown, objectName: string): boolean {
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && typeof (error as Record<string, unknown>).message === 'string'
        ? String((error as Record<string, unknown>).message)
        : '';
  const normalized = rawMessage.toLowerCase();
  return (
    (normalized.includes('schema cache') || normalized.includes('relation')) &&
    normalized.includes(objectName.toLowerCase())
  );
}

function generateConnectionCode(length = CONNECTION_CODE_LENGTH): string {
  return crypto
    .randomUUID()
    .replace(/-/g, '')
    .slice(0, length)
    .toUpperCase();
}

function normalizeConnectionCode(value: string): string {
  return value.trim().toUpperCase();
}

export async function assertUserOwnsPatientProfile(
  ownerUserId: string,
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<Profile> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', patientProfileId)
    .eq('user_id', ownerUserId)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Patient profile not found or access denied.');
  return data as Profile;
}

export async function ensureDoctorProfile(
  doctorUserId: string,
  doctorEmail: string | null | undefined,
  client: SupabaseClient = supabase
): Promise<void> {
  const fallbackName = doctorEmail?.split('@')[0]?.trim() || 'Doctor';
  const { error } = await client.from('doctors').upsert(
    {
      id: doctorUserId,
      name: fallbackName,
      email: doctorEmail || null,
    },
    { onConflict: 'id' }
  );
  if (error) {
    if (isMissingSchemaObject(error, 'doctors')) {
      throw new Error('Doctor connection system is not initialized. Run supabase-migration.sql.');
    }
    throw error;
  }
}

export async function createPendingConnectionCode(
  input: CreatePendingConnectionInput,
  client: SupabaseClient = supabase
): Promise<DoctorPatientConnection> {
  await assertUserOwnsPatientProfile(input.ownerUserId, input.patientProfileId, client);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateConnectionCode();
    const { data, error } = await client
      .from('doctor_patient_connections')
      .insert({
        patient_profile_id: input.patientProfileId,
        connection_code: code,
        status: 'pending',
        doctor_id: null,
      })
      .select('*')
      .single();

    if (!error && data) {
      return data as DoctorPatientConnection;
    }

    if (error && isMissingSchemaObject(error, 'doctor_patient_connections')) {
      throw new Error('Doctor connection system is not initialized. Run supabase-migration.sql.');
    }

    // Retry only when unique-code collision happens
    if (!error || !String(error.message).toLowerCase().includes('duplicate')) {
      throw error;
    }
  }

  throw new Error('Unable to generate a unique connection code. Please retry.');
}

export async function acceptConnectionCode(
  input: AcceptConnectionInput,
  client: SupabaseClient = supabase
): Promise<DoctorPatientConnection> {
  const code = normalizeConnectionCode(input.connectionCode);
  if (!code) {
    throw new Error('Connection code is required.');
  }

  await ensureDoctorProfile(input.doctorUserId, input.doctorEmail, client);

  const { data: connection, error: lookupError } = await client
    .from('doctor_patient_connections')
    .select('*')
    .eq('connection_code', code)
    .maybeSingle();

  if (lookupError) {
    if (isMissingSchemaObject(lookupError, 'doctor_patient_connections')) {
      throw new Error('Doctor connection system is not initialized. Run supabase-migration.sql.');
    }
    throw lookupError;
  }
  if (!connection) throw new Error('Connection code not found.');
  if (connection.status === 'accepted') {
    if (connection.doctor_id === input.doctorUserId) {
      return connection as DoctorPatientConnection;
    }
    throw new Error('Connection code already used by another doctor.');
  }

  const { data, error } = await client
    .from('doctor_patient_connections')
    .update({
      doctor_id: input.doctorUserId,
      status: 'accepted',
    })
    .eq('id', connection.id)
    .eq('status', 'pending')
    .select('*')
    .single();

  if (error) {
    if (isMissingSchemaObject(error, 'doctor_patient_connections')) {
      throw new Error('Doctor connection system is not initialized. Run supabase-migration.sql.');
    }
    throw error;
  }
  return data as DoctorPatientConnection;
}

export async function assertDoctorConnectedToPatientProfile(
  doctorUserId: string,
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<void> {
  const { data, error } = await client
    .from('doctor_patient_connections')
    .select('id')
    .eq('doctor_id', doctorUserId)
    .eq('patient_profile_id', patientProfileId)
    .eq('status', 'accepted')
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isMissingSchemaObject(error, 'doctor_patient_connections')) {
      throw new Error('Doctor connection system is not initialized. Run supabase-migration.sql.');
    }
    throw error;
  }
  if (!data) {
    throw new Error('Doctor is not connected to this patient profile.');
  }
}

export async function listDoctorConnectedPatients(
  doctorUserId: string,
  client: SupabaseClient = supabase
): Promise<ConnectedPatientSummary[]> {
  const { data: connections, error: connectionError } = await client
    .from('doctor_patient_connections')
    .select('id, patient_profile_id, status')
    .eq('doctor_id', doctorUserId)
    .eq('status', 'accepted')
    .order('created_at', { ascending: false });

  if (connectionError) {
    if (isMissingSchemaObject(connectionError, 'doctor_patient_connections')) {
      return [];
    }
    throw connectionError;
  }
  if (!connections || connections.length === 0) return [];

  const profileIds = [...new Set(connections.map((item) => item.patient_profile_id))];
  const { data: profiles, error: profileError } = await client
    .from('profiles')
    .select('id, user_id, name, dob')
    .in('id', profileIds);

  if (profileError) throw profileError;

  const ownerIds = [...new Set((profiles || []).map((item) => item.user_id))];
  const { data: owners, error: ownerError } = await client
    .from('users')
    .select('id, email')
    .in('id', ownerIds);

  if (ownerError) throw ownerError;

  const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
  const ownerById = new Map((owners || []).map((owner) => [owner.id, owner.email as string | null]));

  return connections
    .map((connection) => {
      const profile = profileById.get(connection.patient_profile_id);
      if (!profile) return null;
      return {
        connection_id: connection.id as string,
        patient_profile_id: profile.id as string,
        patient_name: profile.name as string,
        patient_dob: (profile.dob as string | null) || null,
        owner_user_id: profile.user_id as string,
        owner_email: ownerById.get(profile.user_id as string) || null,
        status: connection.status as 'pending' | 'accepted',
      };
    })
    .filter((value): value is ConnectedPatientSummary => Boolean(value));
}

export async function listPatientProfileConnections(
  ownerUserId: string,
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<DoctorPatientConnection[]> {
  await assertUserOwnsPatientProfile(ownerUserId, patientProfileId, client);

  const { data, error } = await client
    .from('doctor_patient_connections')
    .select('*')
    .eq('patient_profile_id', patientProfileId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaObject(error, 'doctor_patient_connections')) {
      return [];
    }
    throw error;
  }
  return (data as DoctorPatientConnection[] | null) || [];
}
