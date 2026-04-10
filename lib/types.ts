export interface Profile {
  id: string;
  user_id: string;
  name: string;
  relation: string;
  created_at: string;
}

export interface Record {
  id: string;
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface TimelineItem {
  record: Record;
  profile: Profile;
}
