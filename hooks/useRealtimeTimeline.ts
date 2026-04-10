'use client';

import { useEffect } from 'react';
import { subscribeToPatientTimeline } from '@/services/timelineService';

export function useRealtimeTimeline(patientProfileId: string, onChange: () => void): void {
  useEffect(() => {
    if (!patientProfileId) return;
    const unsubscribe = subscribeToPatientTimeline(patientProfileId, onChange);
    return unsubscribe;
  }, [patientProfileId, onChange]);
}
