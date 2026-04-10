'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthState } from '@/hooks/useAuthState';
import { safeAuthFetchJson, getAccessTokenSafe } from '@/lib/authFetch';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';
import type { AppUser } from '@/types/domain';

interface UploadResult {
  report: { id: string };
}

const UPLOAD_RETRIES = 2;

export default function LabPage() {
  const { role, loading } = useAuthState();
  const router = useRouter();
  const [patients, setPatients] = useState<AppUser[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dropPulse, setDropPulse] = useState(false);
  const [loadingUpload, setLoadingUpload] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!dropPulse) return;
    const timeout = window.setTimeout(() => setDropPulse(false), 300);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [dropPulse]);

  const fetchPatients = useCallback(async () => {
    const result = await safeAuthFetchJson<AppUser[]>('/api/lab/patients?page=1&pageSize=100');
    if (!result.ok || !result.data) {
      setError(result.error?.message || 'Failed to load patients');
      return;
    }

    setPatients(result.data);
    setError('');
    if (!selectedPatientId && result.data[0]) {
      setSelectedPatientId(result.data[0].id);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    if (loading) return;
    if (role !== 'lab') {
      router.push('/login/lab');
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchPatients();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchPatients, loading, role, router]);

  const uploadReport = async () => {
    if (!file || !selectedPatientId) return;
    setLoadingUpload(true);
    setProgress(0);
    setError('');
    setSuccess('');

    const tokenResult = await getAccessTokenSafe();
    if (!tokenResult.ok || !tokenResult.data) {
      setError(tokenResult.error?.message || 'Session expired');
      setLoadingUpload(false);
      return;
    }
    const accessToken = tokenResult.data.accessToken;

    const attemptUpload = () =>
      new Promise<UploadResult>((resolve, reject) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('patientId', selectedPatientId);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/lab/reports');
        xhr.timeout = 25000;
        xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setProgress(Math.round((event.loaded / event.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText) as UploadResult);
          } else {
            reject(new Error('Upload failed'));
          }
        };
        xhr.onerror = () => reject(new Error('Network upload failure'));
        xhr.ontimeout = () => reject(new Error('Upload timed out'));
        xhr.send(formData);
      });

    let lastError: string | null = null;
    for (let attempt = 0; attempt <= UPLOAD_RETRIES; attempt += 1) {
      try {
        const uploadResult = await attemptUpload();
        if (!uploadResult.report?.id) {
          throw new Error('Upload response missing report id');
        }
        setSuccess('Report uploaded and timeline updated.');
        setFile(null);
        setLoadingUpload(false);
        setProgress(0);
        return;
      } catch (uploadError: unknown) {
        lastError = uploadError instanceof Error ? uploadError.message : 'Upload failed';
      }
    }

    setError(lastError || 'Upload failed');
    setLoadingUpload(false);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-white">Lab workspace</h1>
      <p className="mt-1 text-sm text-slate-300">Upload patient reports with resilient retries and progress tracking.</p>

      <section className="glass-panel mt-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl">
        <label className="mb-2 block text-sm text-slate-200">Assign patient</label>
        <select
          value={selectedPatientId}
          onChange={(event) => setSelectedPatientId(event.target.value)}
          className="h-11 w-full max-w-md rounded-xl border border-slate-400/30 bg-slate-950/45 px-3 text-sm text-slate-50 outline-none backdrop-blur-md transition-[border-color,box-shadow] duration-[var(--motion-standard)] ease-[var(--ease-in-out)] focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/45"
        >
          {patients.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.email}
            </option>
          ))}
        </select>

        <motion.div
          className={`mt-4 rounded-2xl border border-dashed p-4 transition ${
            dragOver ? 'border-cyan-300 bg-cyan-500/10' : 'border-white/20 bg-white/5'
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            setDropPulse(true);
            const droppedFile = event.dataTransfer.files?.[0];
            if (droppedFile) setFile(droppedFile);
          }}
          animate={
            dragOver
              ? {
                  scale: 1.03,
                  boxShadow: "0 0 0 1px rgba(103, 232, 249, 0.45), 0 18px 50px -24px rgba(34, 211, 238, 0.75)",
                }
              : dropPulse
                ? {
                    scale: [1, 1.06, 0.98, 1],
                    boxShadow: [
                      "0 0 0 1px rgba(103, 232, 249, 0.32), 0 18px 50px -24px rgba(34, 211, 238, 0.55)",
                      "0 0 0 1px rgba(103, 232, 249, 0.48), 0 22px 54px -22px rgba(34, 211, 238, 0.8)",
                      "0 0 0 1px rgba(103, 232, 249, 0.28), 0 18px 50px -24px rgba(34, 211, 238, 0.55)",
                      "0 0 0 1px rgba(103, 232, 249, 0.2), 0 12px 36px -26px rgba(34, 211, 238, 0.45)",
                    ],
                  }
                : {
                    scale: 1,
                    boxShadow: "0 0 0 1px rgba(148, 163, 184, 0.25), 0 12px 36px -26px rgba(15, 23, 42, 0.92)",
                  }
          }
          transition={{
            duration: dragOver ? MOTION_DURATION.micro : MOTION_DURATION.standard,
            ease: MOTION_EASE.transition,
          }}
        >
          <p className="text-sm text-slate-200">
            {dragOver ? 'Release to upload this report' : 'Select or drag a lab report file'}
          </p>
          <input
            type="file"
            className="mt-2 block w-full text-sm text-slate-300"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          {file ? <p className="mt-2 text-xs text-cyan-300">{file.name}</p> : null}
        </motion.div>

        {loadingUpload ? (
          <div className="mt-3">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                style={{ width: `${progress}%` }}
              />
              <span className="loading-shimmer opacity-70" />
            </div>
            <p className="mt-1 text-xs text-slate-300">{progress}% uploaded</p>
          </div>
        ) : null}

        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
        {success ? (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
            className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            {success}
          </motion.p>
        ) : null}

        <Button
          className="mt-4"
          loading={loadingUpload}
          onClick={() => void uploadReport()}
          disabled={loadingUpload || !file || !selectedPatientId}
        >
          Upload report
        </Button>
      </section>
    </main>
  );
}
