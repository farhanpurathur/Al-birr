"use client";

import React, { useState } from "react";
import {
  X,
  Phone,
  MapPin,
  Briefcase,
  FileText,
  User,
  Printer,
  Save,
  Trash2,
  Award,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CloudinaryUpload } from "@/components/CloudinaryUpload";
import type { StudentDocument, TeacherRow } from "@/lib/types";

interface TeacherDetailModalProps {
  teacher: TeacherRow;
  assignedClasses: string[];
  onClose: () => void;
  onUpdated: (updated: TeacherRow) => void;
}

const TEACHER_DOC_TYPES = [
  "ID Proof / Aadhar",
  "Qualification Certificate",
  "TTC / Permit Document",
  "Appointment Order",
  "Other Document",
];

export function TeacherDetailModal({
  teacher,
  assignedClasses,
  onClose,
  onUpdated,
}: TeacherDetailModalProps) {
  const supabase = createClient();
  const [designation, setDesignation] = useState(teacher.designation || "Teacher");
  const [serviceType, setServiceType] = useState(teacher.service_type || "Permanent");
  const [serviceBookNo, setServiceBookNo] = useState(teacher.service_book_no || "");
  const [district, setDistrict] = useState(teacher.district || "");
  const [address, setAddress] = useState(teacher.address || "");
  const [remarks, setRemarks] = useState(teacher.remarks || "");
  const [docType, setDocType] = useState(TEACHER_DOC_TYPES[0]);
  const [docs, setDocs] = useState<StudentDocument[]>(
    Array.isArray(teacher.documents) ? teacher.documents : []
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveServiceBook(nextDocs = docs) {
    setSaving(true);
    setMsg(null);
    const { data, error } = await supabase
      .from("teachers")
      .update({
        designation,
        service_type: serviceType,
        service_book_no: serviceBookNo.trim() || null,
        district: district.trim() || null,
        address: address.trim() || null,
        remarks: remarks.trim() || null,
        documents: nextDocs,
      })
      .eq("id", teacher.id)
      .select("*, profiles(*)")
      .single();

    setSaving(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    onUpdated(data as unknown as TeacherRow);
    setMsg("Teacher service book updated.");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {teacher.profiles?.avatar_url ? (
              <img
                src={teacher.profiles.avatar_url}
                alt={teacher.profiles.full_name}
                className="h-12 w-12 rounded-2xl object-cover ring-2 ring-emerald-100"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-sm font-extrabold text-emerald-900">
                {teacher.profiles?.full_name?.slice(0, 2).toUpperCase() || "TC"}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-display truncate text-base sm:text-lg font-extrabold text-slate-900">
                {teacher.profiles?.full_name}
              </h3>
              <p className="truncate text-xs font-semibold text-emerald-700">
                {teacher.employee_code} • {teacher.designation || "Teacher"}
                {assignedClasses.length > 0 ? ` • ${assignedClasses.join(", ")}` : ""}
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

          {/* Basic Info & Service Info */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-800">
                <User className="h-4 w-4" /> Basic Information
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Login Username</span>
                  <strong className="font-mono text-slate-900">
                    {teacher.profiles?.login_id || teacher.employee_code}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Phone</span>
                  {teacher.profiles?.phone ? (
                    <a
                      href={`tel:${teacher.profiles.phone}`}
                      className="inline-flex items-center gap-1 font-bold text-emerald-700 underline"
                    >
                      <Phone className="h-3 w-3" /> {teacher.profiles.phone}
                    </a>
                  ) : (
                    <strong>—</strong>
                  )}
                </div>
                <div>
                  <span className="text-slate-500 block">Date of Birth</span>
                  <strong className="text-slate-900">{teacher.date_of_birth || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Gender</span>
                  <strong className="text-slate-900">{teacher.gender || "—"}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-800">
                <Award className="h-4 w-4" /> Academic &amp; Experience
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Joining Date</span>
                  <strong className="text-slate-900">{teacher.joining_date || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Qualification</span>
                  <strong className="text-slate-900">{teacher.qualification || "—"}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Specialization / Classes</span>
                  <strong className="text-slate-900">
                    {teacher.specialization || "General"}
                    {assignedClasses.length > 0 ? ` (${assignedClasses.join(", ")})` : ""}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Service Book Editable Section */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-900">
              <Briefcase className="h-4 w-4" /> Service Book &amp; Role Details
            </div>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-600">Designation</label>
                <select
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  {[
                    "Teacher",
                    "Head Teacher",
                    "Arabic Teacher",
                    "General Teacher",
                    "Assistant Teacher",
                    "Main Teacher",
                  ].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
                >
                  <option value="Permanent">Permanent</option>
                  <option value="Temporary">Temporary</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">Service Book No</label>
                <input
                  type="text"
                  value={serviceBookNo}
                  onChange={(e) => setServiceBookNo(e.target.value)}
                  placeholder="e.g. SB-3445-409"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-600">District</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="MALAPPURAM"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center gap-1 font-bold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block font-bold text-slate-600">Remarks / TTC Notes</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveServiceBook(docs)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Service Book Details"}
            </button>
          </div>

          {/* Proofs & Certificates */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-700">
              <FileText className="h-4 w-4 text-emerald-700" /> ID Proofs &amp; Certificates
              (Cloudinary)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {TEACHER_DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
              <CloudinaryUpload
                folder="swafwathul-quran/teacher-docs"
                label="Upload Certificate / Proof"
                compact
                onUploaded={async (res) => {
                  const next = [
                    ...docs,
                    { type: docType, url: res.url, name: res.name, status: "Uploaded" },
                  ];
                  setDocs(next);
                  await saveServiceBook(next);
                }}
              />
            </div>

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
                      <button
                        type="button"
                        onClick={async () => {
                          const next = docs.filter((_, i) => i !== idx);
                          setDocs(next);
                          await saveServiceBook(next);
                        }}
                        className="text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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