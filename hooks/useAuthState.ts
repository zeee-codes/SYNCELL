'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { UserRole } from '@/types/domain';
import { getCurrentUserRole, getSession, subscribeToAuthState } from '@/services/authService';

interface AuthState {
  session: Session | null;
  role: UserRole | null;
  loading: boolean;
}

export function useAuthState(): AuthState {
  const [state, setState] = useState<AuthState>({
    session: null,
    role: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const session = await getSession();
        const role = session ? await getCurrentUserRole() : null;
        if (!active) return;
        setState({ session, role, loading: false });
      } catch {
        if (!active) return;
        setState({ session: null, role: null, loading: false });
      }
    };

    void bootstrap();

    const unsubscribe = subscribeToAuthState((session, role) => {
      if (!active) return;
      setState({ session, role, loading: false });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return state;
}
