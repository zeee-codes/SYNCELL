"use client";

import { motion } from "framer-motion";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getAccessTokenSafe, safeAuthFetchJson } from "@/lib/authFetch";

interface UploadBoxProps {
  profileId: string;
  onCreated: () => void;
}

interface UploadResult {
  url: string;
}

const UPLOAD_RETRIES = 2;
const UPLOAD_TIMEOUT_MS = 20000;

export function UploadBox({ profileId, onCreated }: UploadBoxProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("lab");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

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
          resolve(JSON.parse(xhr.responseText) as UploadResult);
        } else {
          reject(new Error("Upload failed"));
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
      setError("Could not save this record. Please retry.");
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
          const droppedFile = event.dataTransfer.files?.[0];
          if (droppedFile) setFile(droppedFile);
        }}
        animate={{ scale: dragOver ? 1.01 : 1 }}
        className={`rounded-2xl border border-dashed p-4 transition ${
          dragOver ? "border-cyan-300 bg-cyan-500/10" : "border-white/20 bg-white/5"
        }`}
      >
        <p className="text-sm text-slate-200">Drag & drop a file here or pick one.</p>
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
          <div className="h-2 w-full rounded-full bg-white/10">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-slate-300">{progress}% uploaded</p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-300">{success}</p> : null}

      <Button type="submit" disabled={loading}>
        {loading ? "Saving..." : "Create Record"}
      </Button>
    </form>
  );
}

