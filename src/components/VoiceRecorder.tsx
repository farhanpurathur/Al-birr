"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, UploadCloud, Loader2, AlertCircle } from "lucide-react";

interface VoiceRecorderProps {
  currentUrl?: string | null;
  folder?: string;
  onUploaded: (url: string) => void;
  onClear?: () => void;
}

export function VoiceRecorder({
  currentUrl,
  folder = "swafwathul-quran/voice-notes",
  onUploaded,
  onClear,
}: VoiceRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [localBlob, setLocalBlob] = useState<Blob | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setLocalBlob(blob);
        if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
        setLocalPreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorderRef.current = mr;
      mr.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError("Microphone access denied or unavailable in this browser.");
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function uploadVoice() {
    if (!localBlob) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", localBlob, `voice-note-${Date.now()}.webm`);
      fd.append("folder", folder);
      fd.append("resourceType", "audio");

      const res = await fetch("/api/cloudinary/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Voice upload failed");

      onUploaded(json.url);
      setLocalBlob(null);
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice upload failed");
    } finally {
      setUploading(false);
    }
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Voice Note (Quran / Instructions)
        </span>
        {recording && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            <span className="h-2 w-2 animate-ping rounded-full bg-rose-600" />
            Recording {mm}:{ss}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <Mic className="h-4 w-4" />
            {currentUrl || localPreviewUrl ? "Record New Voice" : "Record Voice Note"}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Stop Recording
          </button>
        )}

        {localBlob && !recording && (
          <button
            type="button"
            onClick={uploadVoice}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            {uploading ? "Saving Voice..." : "Save Voice to Cloudinary"}
          </button>
        )}
      </div>

      {localPreviewUrl && (
        <div className="flex items-center gap-2">
          <audio controls src={localPreviewUrl} className="h-9 w-full max-w-sm" />
          <button
            type="button"
            onClick={() => {
              setLocalBlob(null);
              setLocalPreviewUrl(null);
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {currentUrl && !localPreviewUrl && (
        <div className="flex items-center gap-2 rounded-xl bg-white p-2 border border-emerald-100">
          <audio controls src={currentUrl} className="h-9 w-full max-w-sm" />
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              title="Remove saved voice note"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="flex items-start gap-1.5 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}