"use client";

import React, { useRef, useState } from "react";
import { Upload, Loader2, CheckCircle2, AlertCircle, X } from "lucide-react";

interface CloudinaryUploadProps {
  folder?: string;
  resourceType?: "auto" | "image" | "video" | "raw" | "audio";
  accept?: string;
  label?: string;
  currentUrl?: string | null;
  onUploaded: (result: {
    url: string;
    public_id: string;
    resource_type: string;
    name: string;
  }) => void;
  onClear?: () => void;
  compact?: boolean;
}

export function CloudinaryUpload({
  folder = "swafwathul-quran",
  resourceType = "auto",
  accept = "image/*,application/pdf,video/*,audio/*",
  label = "Upload to Cloudinary",
  currentUrl,
  onUploaded,
  onClear,
  compact = false,
}: CloudinaryUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      fd.append("resourceType", resourceType);

      const res = await fetch("/api/cloudinary/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Upload failed");
      }

      setDoneName(file.name);
      onUploaded({
        url: json.url,
        public_id: json.public_id,
        resource_type: json.resource_type,
        name: file.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60 ${
            compact ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {uploading ? "Uploading to Cloudinary..." : label}
        </button>

        {currentUrl && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <a
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
              className="max-w-[180px] truncate font-medium text-emerald-700 underline"
            >
              {doneName || "Uploaded file"}
            </a>
            {onClear && (
              <button
                type="button"
                onClick={() => {
                  setDoneName(null);
                  onClear();
                }}
                className="text-slate-400 hover:text-rose-600"
                title="Remove"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}