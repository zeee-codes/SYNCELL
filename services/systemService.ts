import { supabase } from '@/lib/supabaseClient';
import { getCurrentUser } from '@/services/authService';

export interface DebugStatus {
  supabaseConfigured: boolean;
  userAuthenticated: boolean;
  databaseConnection: boolean;
  tablesExist: boolean;
  supabaseUrl?: string;
  userId?: string;
  storageBuckets: string[];
  hasRecordsBucket: boolean;
  errors: string[];
}

export async function getDebugStatus(): Promise<DebugStatus> {
  const results: DebugStatus = {
    supabaseConfigured: false,
    userAuthenticated: false,
    databaseConnection: false,
    tablesExist: false,
    storageBuckets: [],
    hasRecordsBucket: false,
    errors: [],
  };

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    results.supabaseConfigured = Boolean(supabaseUrl && supabaseKey);
    results.supabaseUrl = supabaseUrl;

    const user = await getCurrentUser();
    results.userAuthenticated = Boolean(user);
    results.userId = user?.id;

    const { error: dbError } = await supabase.from('profiles').select('id').limit(1);
    results.databaseConnection = !dbError;
    results.tablesExist = !dbError;
    if (dbError) results.errors.push(`Database: ${dbError.message}`);

    const { data: buckets, error: storageError } = await supabase.storage.listBuckets();
    if (storageError) {
      results.errors.push(`Storage: ${storageError.message}`);
    } else {
      results.storageBuckets = (buckets || []).map((bucket) => bucket.name);
      results.hasRecordsBucket = results.storageBuckets.includes('records');
    }
  } catch (error: unknown) {
    results.errors.push(error instanceof Error ? error.message : 'Unexpected debug error');
  }

  return results;
}
