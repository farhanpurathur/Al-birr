"use client";

import React, { useState } from "react";
import {
  X,
  Phone,
  MapPin,
  HeartPulse,
  FileText,
  GraduationCap,
  User,
  Printer,
  Save,
  Trash2,
  ArrowRightLeft,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CloudinaryUpload } from "@/components/CloudinaryUpload";
import type { ClassRow, StudentDocument, StudentRow } from "@/lib/types";

interface StudentDetailModalProps {
  student: StudentRow;
  classes: ClassRow[];
  canEdit: boolean;
  onClose: () => void;
  onUpdated: (updated: StudentRow) => void;
}

const DOC_TYPES = [
  "Birth Certificate",
  "Age Relaxation Approval",
  "Aadhar Card",
  "Transfer Certificate",
  "Medical Certificate",
  "Other Document",
];

export function StudentDetailModal({
  student,
  classes,
  canEdit,
  onClose,
  onUpdated,
}: StudentDetailModalProps) {
  const supabase = createClient();
  const [healthNotes, setHealthNotes] = useState(student.health_notes || "");
  const [transferClassId, setTransferClassId] = useState(student.class_id || "");
  const [division, setDivision] = useState(student.division || "A");
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [docs, setDocs] = useState<StudentDocument[]>(
    Array.isArray(student.documents) ? student.documents : []
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveProfileExtras(nextDocs = docs) {
    setSaving(true);
    setMsg(null);
    const { data, error } = await supabase
      .from("students")
      .update({
        health_notes: healthNotes.trim() || null,
        class_id: transferClassId || null,
        division: division.trim() || "A",
        documents: nextDocs,
      })
      .eq("id", student.id)
      .select("*, profiles(*), classes(*)")
      .single();

    setSaving(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    onUpdated(data as unknown as StudentRow);
    setMsg("Saved student profile details.");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {student.photo_url ? (
              <img
                src={student.photo_url}
                alt={student.profiles?.full_name || ""}
                className="h-12 w-12 rounded-2xl object-cover ring-2 ring-emerald-100"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-sm font-extrabold text-emerald-900">
                {student.profiles?.full_name?.slice(0, 2).toUpperCase() || "ST"}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display truncate text-base sm:text-lg font-extrabold text-slate-900">
                {student.profiles?.full_name}
              </h3>
              <p className="truncate text-xs font-semibold text-emerald-700">
                {student.admission_no} • {student.classes?.name || "Unassigned"} (Div{" "}
                {student.division || "A"})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {msg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-800">
              {msg}
            </div>
          )}

          {/* 1. Basic & Academic Info */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-800">
                <User className="h-4 w-4" /> Basic Information
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Login Username</span>
                  <strong className="font-mono text-slate-900">
                    {student.profiles?.login_id || "—"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Gender</span>
                  <strong className="text-slate-900">{student.gender || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Date of Birth</span>
                  <strong className="text-slate-900">{student.date_of_birth || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Blood Group</span>
                  <strong className="text-slate-900">{student.blood_group || "—"}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-800">
                <GraduationCap className="h-4 w-4" /> Admission &amp; Academic
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Admission No</span>
                  <strong className="text-slate-900">{student.admission_no}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Roll No</span>
                  <strong className="text-slate-900">{student.roll_no || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Admission Type</span>
                  <strong className="text-slate-900">
                    {student.admission_type || "New Student"}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Hifz Level</span>
                  <strong className="text-slate-900">{student.hifz_level || "Amma Juz"}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Contact & Guardian */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-800">
              <Phone className="h-4 w-4" /> Parent &amp; Contact Information
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <span className="text-slate-500 block">Parent / Guardian</span>
                <strong className="text-slate-900">{student.guardian_name}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Primary Phone</span>
                <a
                  href={`tel:${student.guardian_phone}`}
                  className="font-bold text-emerald-700 underline"
                >
                  {student.guardian_phone}
                </a>
              </div>
              <div>
                <span className="text-slate-500 block">Secondary Phone</span>
                <strong className="text-slate-900">{student.secondary_phone || "—"}</strong>
              </div>
            </div>
            {student.address && (
              <div className="pt-1 flex items-start gap-1.5 text-xs text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                <span>{student.address}</span>
              </div>
            )}
          </div>

          {/* 3. Class Promotion / Division & Health Notes */}
          {canEdit && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-900">
                <ArrowRightLeft className="h-4 w-4" /> Class Promotion / Division &amp; Health Notes
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Class (Promote / Transfer)
                  </label>
                  <select
                    value={transferClassId}
                    onChange={(e) => setTransferClassId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Division</label>
                  <input
                    type="text"
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
                  <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
                  Health Records &amp; Notes
                </label>
                <textarea
                  rows={2}
                  value={healthNotes}
                  onChange={(e) => setHealthNotes(e.target.value)}
                  placeholder="Enter any allergies, medical conditions, or important health notes..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveProfileExtras(docs)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Class & Health Details"}
              </button>
            </div>
          )}

          {/* 4. Documents Uploads */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-700">
              <FileText className="h-4 w-4 text-emerald-700" /> Documents (Cloudinary)
            </div>

            {canEdit && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
                <CloudinaryUpload
                  folder="swafwathul-quran/student-docs"
                  label="Upload Document"
                  compact
                  onUploaded={async (res) => {
                    const next = [
                      ...docs,
                      { type: docType, url: res.url, name: res.name, status: "Uploaded" },
                    ];
                    setDocs(next);
                    await saveProfileExtras(next);
                  }}
                />
              </div>
            )}

            {docs.length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {docs.map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2">
                    <div>
                      <strong className="text-slate-900">{d.type}</strong>
                      {d.name && <span className="ml-2 text-slate-500">({d.name})</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-emerald-700 underline"
                      >
                        View
                      </a>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = docs.filter((_, i) => i !== idx);
                            setDocs(next);
                            await saveProfileExtras(next);
                          }}
                          className="text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}