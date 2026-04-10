'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { HorizontalTimeline } from '@/components/features/HorizontalTimeline';
import { safeAuthFetchJson } from '@/lib/authFetch';
import { useAuthState } from '@/hooks/useAuthState';
import { useRealtimeTimeline } from '@/hooks/useRealtimeTimeline';
import type { ConnectedPatientSummary, TimelineEvent } from '@/types/domain';

export default function DoctorPage() {
  const { role, loading } = useAuthState();
  const router = useRouter();

  const [patients, setPatients] = useState<ConnectedPatientSummary[]>([]);
  const [selectedPatientProfileId, setSelectedPatientProfileId] = useState('');
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [connectionCode, setConnectionCode] = useState('');
  const [acceptingCode, setAcceptingCode] = useState(false);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('doctor_note');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.patient_profile_id === selectedPatientProfileId) || null,
    [patients, selectedPatientProfileId]
  );

  const fetchConnectedPatients = useCallback(async () => {
    const result = await safeAuthFetchJson<ConnectedPatientSummary[]>('/api/doctor/patients');
    if (!result.ok || !result.data) {
      setError(result.error?.message || 'Failed to load connected patients');
      return;
    }

    setPatients(result.data);
    setError('');
    if (!selectedPatientProfileId && result.data.length > 0) {
      setSelectedPatientProfileId(result.data[0].patient_profile_id);
    }
  }, [selectedPatientProfileId]);

  const fetchTimeline = useCallback(async () => {
    if (!selectedPatientProfileId) return;
    const result = await safeAuthFetchJson<TimelineEvent[]>(
      `/api/patients/${selectedPatientProfileId}/timeline?page=1&pageSize=100`
    );
    if (!result.ok || !result.data) {
      setError(result.error?.message || 'Failed to load patient timeline');
      return;
    }
    setTimeline(result.data);
    setError('');
  }, [selectedPatientProfileId]);

  useEffect(() => {
    if (loading) return;
    if (role !== 'doctor') {
      router.push('/login/doctor');
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchConnectedPatients();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchConnectedPatients, loading, role, router]);

  useEffect(() => {
    if (!selectedPatientProfileId) return;
    const timer = window.setTimeout(() => {
      void fetchTimeline();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchTimeline, selectedPatientProfileId]);

  useRealtimeTimeline(selectedPatientProfileId, () => {
    void fetchTimeline();
  });

  const acceptCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!connectionCode.trim()) return;

    setAcceptingCode(true);
    setError('');
    setSuccess('');

    const result = await safeAuthFetchJson('/api/connections/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionCode: connectionCode.trim() }),
    });

    setAcceptingCode(false);
    if (!result.ok) {
      setError(result.error?.message || 'Failed to accept connection code');
      return;
    }

    setConnectionCode('');
    setSuccess('Connection accepted. Patient is now available in your dashboard.');
    await fetchConnectedPatients();
  };

  const createEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPatientProfileId || !title.trim()) return;

    setSavingEvent(true);
    setError('');
    setSuccess('');

    let fileUrl: string | null = null;
    if (file) {
      const formData = new FormData();
      formData.append('file', file);

      const uploadResult = await safeAuthFetchJson<{ url: string }>('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadResult.ok || !uploadResult.data?.url) {
        setSavingEvent(false);
        setError(uploadResult.error?.message || 'File upload failed');
        return;
      }
      fileUrl = uploadResult.data.url;
    }

    const createResult = await safeAuthFetchJson('/api/doctor/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientProfileId: selectedPatientProfileId,
        title: title.trim(),
        description: description.trim() || null,
        eventType: eventType.trim(),
        eventDate: eventDate ? new Date(eventDate).toISOString() : new Date().toISOString(),
        fileUrl,
      }),
    });

    setSavingEvent(false);
    if (!createResult.ok) {
      setError(createResult.error?.message || 'Failed to create event');
      return;
    }

    setTitle('');
    setDescription('');
    setFile(null);
    setEventType('doctor_note');
    setEventDate(new Date().toISOString().slice(0, 10));
    setSuccess('Medical event created successfully.');
    await fetchTimeline();
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-white">Doctor dashboard</h1>
      <p className="mt-1 text-sm text-slate-300">
        Accept patient connection codes, manage connected profiles, and add medical events.
      </p>

      {error ? <p className="mt-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}
      {success ? <p className="mt-4 rounded-lg bg-emerald-500/15 p-3 text-sm text-emerald-200">{success}</p> : null}

      <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold text-white">Accept patient connection code</h2>
        <form onSubmit={acceptCode} className="mt-3 flex flex-col gap-3 sm:flex-row">
          <Input
            value={connectionCode}
            onChange={(event) => setConnectionCode(event.target.value.toUpperCase())}
            placeholder="Enter connection code"
            className="max-w-sm"
          />
          <Button type="submit" loading={acceptingCode} disabled={acceptingCode || !connectionCode.trim()}>
            Connect patient
          </Button>
        </form>
      </section>

      <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
        <label className="mb-2 block text-sm text-slate-200">Connected patient profiles</label>
        <select
          value={selectedPatientProfileId}
          onChange={(event) => setSelectedPatientProfileId(event.target.value)}
          className="h-11 w-full max-w-lg rounded-xl border border-slate-400/30 bg-slate-950/40 px-3 text-sm text-slate-50 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40"
        >
          <option value="">Select a connected patient profile</option>
          {patients.map((patient) => (
            <option key={patient.connection_id} value={patient.patient_profile_id}>
              {patient.patient_name} {patient.patient_dob ? `(${patient.patient_dob})` : ''}
            </option>
          ))}
        </select>
      </section>

      {selectedPatient ? (
        <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
          <h2 className="text-lg font-semibold text-white">Patient summary</h2>
          <p className="mt-2 text-sm text-slate-200">
            <span className="font-medium text-cyan-300">Name:</span> {selectedPatient.patient_name}
          </p>
          <p className="mt-1 text-sm text-slate-200">
            <span className="font-medium text-cyan-300">DOB:</span> {selectedPatient.patient_dob || 'Not set'}
          </p>
          <p className="mt-1 text-sm text-slate-200">
            <span className="font-medium text-cyan-300">Owner account:</span>{' '}
            {selectedPatient.owner_email || selectedPatient.owner_user_id}
          </p>
        </section>
      ) : null}

      <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold text-white">Create medical event</h2>
        <form onSubmit={createEvent} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm text-slate-200">Title</label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-200">Event type</label>
              <Input value={eventType} onChange={(event) => setEventType(event.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-200">Event date</label>
              <Input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} required />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-200">Description</label>
            <Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-200">Attachment (optional)</label>
            <input
              type="file"
              className="block w-full text-sm text-slate-300"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <Button type="submit" loading={savingEvent} disabled={savingEvent || !selectedPatientProfileId || !title.trim()}>
            Save event
          </Button>
        </form>
      </section>

      <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-semibold text-white">Patient timeline</h2>
        <div className="mt-4">
          <HorizontalTimeline events={timeline} emptyLabel="No timeline events for this patient profile yet." />
        </div>
      </section>
    </main>
  );
}
