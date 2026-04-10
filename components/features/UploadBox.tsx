'use client';

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getAccessTokenSafe, safeAuthFetchJson } from "@/lib/authFetch";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

interface UploadBoxProps {
  profileId: string;
  onCreated: () => void;
}

interface UploadResult {
  url: string;
}

const UPLOAD_RETRIES = 2;
const UPLOAD_TIMEOUT_MS = 20000;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === 'string' && error.trim()) return error.trim();
  if (error && typeof error === 'object') {
    const payload = error as Record<string, unknown>;
    if (typeof payload.message === 'string' && payload.message.trim()) return payload.message.trim();
    if (typeof payload.error === 'string' && payload.error.trim()) return payload.error.trim();
  }
  return fallback;
}

export function UploadBox({ profileId, onCreated }: UploadBoxProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("lab");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dropPulse, setDropPulse] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!dropPulse) return;
    const timeout = window.setTimeout(() => setDropPulse(false), 320);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [dropPulse]);

  const uploadWithProgress = async (selectedFile: File): Promise<UploadResult> => {
    const tokenResult = await getAccessTokenSafe();
    if (!tokenResult.ok || !tokenResult.data) {
      throw new Error(tokenResult.error?.message || "Your session has expired. Please sign in again.");
    }
    const accessToken = tokenResult.data.accessToken;

    const sendUploadAttempt = () =>
      new Promise<UploadResult>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
      xhr.timeout = UPLOAD_TIMEOUT_MS;
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as UploadResult;
            if (!parsed?.url) {
              reject(new Error("Upload response is missing file URL"));
              return;
            }
            resolve(parsed);
          } catch {
            reject(new Error("Upload response could not be parsed"));
          }
        } else {
          let serverMessage = `Upload failed (${xhr.status})`;
          try {
            const payload = JSON.parse(xhr.responseText) as { error?: string; message?: string };
            serverMessage = payload.error || payload.message || serverMessage;
          } catch {
            // Keep fallback message when response is not JSON.
          }
          reject(new Error(serverMessage));
        }
      };
      xhr.onerror = () => reject(new Error("Upload network error"));
      xhr.ontimeout = () => reject(new Error("Upload timed out"));
      const formData = new FormData();
      formData.append("file", selectedFile);
      xhr.send(formData);
    });

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= UPLOAD_RETRIES; attempt += 1) {
      try {
        return await sendUploadAttempt();
      } catch (error) {
        lastError = error as Error;
      }
    }

    throw lastError || new Error("Upload failed");
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    setProgress(0);

    try {
      let fileUrl = "";
      if (file) {
        const uploadResult = await uploadWithProgress(file);
        fileUrl = uploadResult.url;
      }

      const result = await safeAuthFetchJson<{ id: string }>("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_id: profileId,
          title,
          type,
          date,
          notes: notes || undefined,
          file_url: fileUrl || undefined,
        }),
      });

      if (!result.ok) {
        throw new Error(result.error?.message || "Failed to create record");
      }

      setTitle("");
      setType("lab");
      setDate("");
      setNotes("");
      setFile(null);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = "";
      setSuccess("Record added successfully.");
      onCreated();
    } catch (submitError: unknown) {
      console.error("Record upload/create failed", submitError);
      setError(extractErrorMessage(submitError, "Could not save this record. Please retry."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-200">Title</label>
          <Input required value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-200">Type</label>
          <select
            className="h-11 w-full rounded-xl border border-slate-400/30 bg-slate-950/40 px-3 text-sm text-slate-50 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="lab">Lab</option>
            <option value="doctor">Doctor</option>
            <option value="meds">Meds</option>
            <option value="vaccine">Vaccine</option>
            <option value="surgery">Surgery</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-200">Date</label>
          <Input type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-200">Notes</label>
        <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
      </div>

      <motion.div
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
        className={`rounded-2xl border border-dashed p-4 transition ${
          dragOver ? "border-cyan-300 bg-cyan-500/10" : "border-white/20 bg-white/5"
        } will-change-transform`}
      >
        <p className="text-sm text-slate-200">
          {dragOver ? "Release to attach this file" : "Drag & drop a file here or pick one."}
        </p>
        <input
          ref={fileRef}
          type="file"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="mt-2 block w-full text-sm text-slate-300"
        />
        {file ? <p className="mt-2 text-xs text-cyan-300">{file.name}</p> : null}
      </motion.div>

      {loading && progress > 0 ? (
        <div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
            <span className="loading-shimmer opacity-70" />
          </div>
          <p className="mt-1 text-xs text-slate-300">{progress}% uploaded</p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {success ? (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
          className="inline-flex items-center gap-2 text-sm text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </motion.p>
      ) : null}

      <Button type="submit" loading={loading} disabled={loading}>
        Create Record
      </Button>
    </form>
  );
}

