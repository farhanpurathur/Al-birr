"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, FileSpreadsheet, Loader2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import type { ClassRow, StudentRow, TeacherRow } from "@/lib/types";

interface BulkImportPanelProps {
  mode: "teachers" | "students";
  classes?: ClassRow[];
  onImported: (result: { teachers?: TeacherRow[]; students?: StudentRow[] }) => void;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseCsvText(raw: string): Array<Record<string, string>> {
  const clean = raw.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
}

export function BulkImportPanel({ mode, classes = [], onImported }: BulkImportPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [defaultClassId, setDefaultClassId] = useState(classes[0]?.id || "");
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState<{
    okCount: number;
    failures: Array<{ row: number; identifier: string; error: string }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const classByName = useMemo(() => {
    const map = new Map<string, ClassRow>();
    classes.forEach((c) => map.set(c.name.trim().toLowerCase(), c));
    return map;
  }, [classes]);

  function downloadTemplate() {
    let csv = "";
    let filename = "";
    if (mode === "teachers") {
      filename = "teachers-import-template.csv";
      csv = [
        "full_name,employee_code,username,password,email,phone,qualification,specialization",
        '"Usthad Muhammed Ali",TCH-101,usthad.ali,Pass@1234,usthad.ali@swafwathulquran.edu,+919876543210,"Fazil / B.A.","Quran & Tajweed"',
        '"Usthadha Fathima",TCH-102,usthadha.fathima,Pass@1234,,+919876543211,"Al-Birr Certified","Arabic & Akhlaq"',
      ].join("\n");
    } else {
      const sampleClass = classes[0]?.name || "Al Birr KG-1 (Alif)";
      filename = "students-import-template.csv";
      csv = [
        "full_name,admission_no,username,password,class_name,roll_no,guardian_name,guardian_phone,secondary_phone,gender,date_of_birth,blood_group,hifz_level,address,email",
        `"Amina Fathima",STD-201,amina.201,Student@123,"${sampleClass}",01,"Abdul Kareem",+919876500001,,Girl,2019-05-14,O+,"Amma Juz","Tanur, Malappuram",`,
        `"Zaid Muhammed",STD-202,zaid.202,Student@123,"${sampleClass}",02,"Rashid Ali",+919876500002,,Boy,2019-08-22,B+,"Juz 29","Puthiyangadi",`,
      ].join("\n");
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setReport(null);
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.length === 0) {
      setError("CSV file has no data rows. Download the template first.");
      setRows([]);
    } else {
      setRows(parsed);
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function runBulkImport() {
    if (rows.length === 0) return;
    setImporting(true);
    setError(null);
    setReport(null);

    try {
      if (mode === "teachers") {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "bulk_create_teachers", rows }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Bulk import failed");
        const created = (json.created || []) as TeacherRow[];
        setReport({ okCount: created.length, failures: json.failures || [] });
        if (created.length > 0) {
          onImported({ teachers: created });
        }
      } else {
        const mappedRows = rows.map((r) => {
          const matchedClass = r.class_name
            ? classByName.get(r.class_name.trim().toLowerCase())
            : undefined;
          return {
            ...r,
            class_id: matchedClass?.id || defaultClassId || undefined,
          };
        });
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "bulk_create_students", rows: mappedRows }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Bulk import failed");
        const created = (json.created || []) as StudentRow[];
        setReport({ okCount: created.length, failures: json.failures || [] });
        if (created.length > 0) {
          onImported({ students: created });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk import error");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/40 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-display text-base font-bold text-slate-900">
              Bulk Import {mode === "teachers" ? "Teachers" : "Students"} (CSV)
            </h4>
            <p className="text-xs text-slate-600">
              Download the CSV template, fill each user&apos;s own username &amp; password, and upload.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition"
          >
            <Download className="h-4 w-4" />
            Download Template (.csv)
          </button>

          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition"
          >
            <Upload className="h-4 w-4" />
            Upload CSV File
          </button>
        </div>
      </div>

      {mode === "students" && classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-700">
            Fallback Class (used if CSV <code>class_name</code> is blank):
          </span>
          <select
            value={defaultClassId}
            onChange={(e) => setDefaultClassId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="max-h-52 overflow-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">{mode === "teachers" ? "Staff Code" : "Adm No"}</th>
                  <th className="px-3 py-2">Username</th>
                  <th className="px-3 py-2">Password</th>
                  {mode === "students" && <th className="px-3 py-2">Class</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                    <td className="px-3 py-2 font-semibold">{r.full_name || "—"}</td>
                    <td className="px-3 py-2">
                      {mode === "teachers" ? r.employee_code || "—" : r.admission_no || "—"}
                    </td>
                    <td className="px-3 py-2 font-mono">{r.username || "(auto)"}</td>
                    <td className="px-3 py-2">
                      {r.password ? "••••••" : <span className="text-rose-600 font-bold">Missing!</span>}
                    </td>
                    {mode === "students" && (
                      <td className="px-3 py-2">{r.class_name || "(fallback)"}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">
              {rows.length} row(s) ready to import
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRows([])}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={runBulkImport}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 disabled:opacity-60"
              >
                {importing && <Loader2 className="h-4 w-4 animate-spin" />}
                {importing ? "Importing..." : `Import ${rows.length} ${mode}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            Imported {report.okCount} {mode} successfully.
            {report.failures.length > 0 && (
              <span className="text-rose-700">({report.failures.length} failed)</span>
            )}
          </div>
          {report.failures.length > 0 && (
            <ul className="space-y-1 pl-6 list-disc text-rose-700">
              {report.failures.map((f) => (
                <li key={f.row}>
                  Row {f.row} ({f.identifier}): {f.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
