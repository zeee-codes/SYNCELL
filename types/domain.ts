export type UserRole = 'user' | 'doctor' | 'lab' | 'patient';
export type EventCreatorRole = 'user' | 'doctor';

export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  name: string;
  dob: string | null;
  age: number | null;
  gender: string | null;
  relation: string | null;
  share_token: string | null;
  is_share_enabled: boolean;
  created_at: string;
}

export interface MedicalRecord {
  id: string;
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url: string | null;
  notes: string | null;
  created_by: string | null;
  creator_role: EventCreatorRole | null;
  attachment_urls: string[];
  created_at: string;
}

export interface TimelineItem {
  record: MedicalRecord;
  profile: Profile;
}

export interface Report {
  id: string;
  patient_id: string;
  uploaded_by: string;
  file_url: string;
  extracted_data: Record<string, unknown> | null;
  created_at: string;
}

export interface TimelineEvent {
  id: string;
  patient_id: string | null;
  patient_profile_id: string;
  created_by: string;
  creator_role: EventCreatorRole;
  type: string;
  title: string;
  description: string | null;
  date: string;
  related_report_id: string | null;
  related_note_id: string | null;
  attachment_urls: string[];
  created_at: string;
}

export interface DoctorNote {
  id: string;
  doctor_id: string;
  patient_id: string;
  note: string;
  created_at: string;
}

export interface DoctorPatientConnection {
  id: string;
  doctor_id: string | null;
  patient_profile_id: string;
  connection_code: string;
  status: 'pending' | 'accepted';
  created_at: string;
}

export interface ConnectedPatientSummary {
  connection_id: string;
  patient_profile_id: string;
  patient_name: string;
  patient_dob: string | null;
  owner_user_id: string;
  owner_email: string | null;
  status: 'pending' | 'accepted';
}
