"use client";

import React, { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { ClassRow, StudentRow, TeacherRow } from "@/lib/types";

interface BulkImportPanelProps {
  mode: "teachers" | "students";
  classes?: ClassRow[];
  onImported: (result: { teachers?: TeacherRow[]; students?: StudentRow[] }) => void;
}

function normalizeHeader(h: string): string {
  return String(h || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function normalizeRow(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  Object.entries(raw).forEach(([k, v]) => {
    const key = normalizeHeader(k);
    if (!key) return;
    if (v instanceof Date && !Number.isNaN(v.getTime())) {
      out[key] = v.toISOString().slice(0, 10);
    } else {
      out[key] = v === null || v === undefined ? "" : String(v).trim();
    }
  });
  return out;
}

export function BulkImportPanel({ mode, classes = [], onImported }: BulkImportPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [defaultClassId, setDefaultClassId] = useState(classes[0]?.id || "");
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [fileName, setFileName] = useState<string>("");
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

  function getTemplateData() {
    if (mode === "teachers") {
      return {
        headers: [
          "full_name",
          "employee_code",
          "username",
          "password",
          "email",
          "phone",
          "qualification",
          "specialization",
        ],
        sampleRows: [
          [
            "Usthad Muhammed Ali",
            "TCH-101",
            "usthad.ali",
            "Pass@1234",
            "usthad.ali@swafwathulquran.edu",
            "+919876543210",
            "Fazil / B.A.",
            "Quran & Tajweed",
          ],
          [
            "Usthadha Fathima",
            "TCH-102",
            "usthadha.fathima",
            "Pass@1234",
            "",
            "+919876543211",
            "Al-Birr Certified",
            "Arabic & Akhlaq",
          ],
        ],
      };
    }

    const sampleClass = classes[0]?.name || "Al Birr KG-1 (Alif)";
    return {
      headers: [
        "full_name",
        "admission_no",
        "username",
        "password",
        "class_name",
        "roll_no",
        "guardian_name",
        "guardian_phone",
        "secondary_phone",
        "gender",
        "date_of_birth",
        "blood_group",
        "hifz_level",
        "address",
        "email",
      ],
      sampleRows: [
        [
          "Amina Fathima",
          "STD-201",
          "amina.201",
          "Student@123",
          sampleClass,
          "01",
          "Abdul Kareem",
          "+919876500001",
          "",
          "Girl",
          "2019-05-14",
          "O+",
          "Amma Juz",
          "Tanur, Malappuram",
          "",
        ],
        [
          "Zaid Muhammed",
          "STD-202",
          "zaid.202",
          "Student@123",
          sampleClass,
          "02",
          "Rashid Ali",
          "+919876500002",
          "",
          "Boy",
          "2019-08-22",
          "B+",
          "Juz 29",
          "Puthiyangadi",
          "",
        ],
      ],
    };
  }

  function downloadExcelTemplate() {
    const { headers, sampleRows } = getTemplateData();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    ws["!cols"] = headers.map((h) => ({ wch: Math.max(h.length + 4, 18) }));
    XLSX.utils.book_append_sheet(wb, ws, mode === "teachers" ? "Teachers" : "Students");

    if (mode === "students" && classes.length > 0) {
      const classSheet = XLSX.utils.aoa_to_sheet([
        ["Available Class Names (copy into class_name)"],
        ...classes.map((c) => [c.name]),
      ]);
      classSheet["!cols"] = [{ wch: 36 }];
      XLSX.utils.book_append_sheet(wb, classSheet, "Classes Reference");
    }

    XLSX.writeFile(wb, `${mode}-import-template.xlsx`);
  }

  function downloadCsvTemplate() {
    const { headers, sampleRows } = getTemplateData();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${mode}-import-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setReport(null);
    setFileName(file.name);

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array", cellDates: true });
      const firstSheetName = wb.SheetNames[0];
      if (!firstSheetName) {
        throw new Error("No sheets found in the uploaded file.");
      }
      const ws = wb.Sheets[firstSheetName];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
        defval: "",
        raw: false,
      });
      const parsed = rawJson
        .map(normalizeRow)
        .filter((r) => Object.values(r).some((val) => val.length > 0));

      if (parsed.length === 0) {
        setError("No data rows found. Download the Excel or CSV template first.");
        setRows([]);
      } else {
        setRows(parsed);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read file. Please upload a valid .xlsx, .xls, or .csv file."
      );
      setRows([]);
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
    <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-white p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-display text-sm sm:text-base font-bold text-slate-900">
              Bulk Import {mode === "teachers" ? "Teachers" : "Students"} (Excel &amp; CSV)
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Download an Excel (.xlsx) or CSV template, enter each user&apos;s own username &amp;
              password, and upload.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadExcelTemplate}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Excel Template
          </button>
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            CSV Template
          </button>

          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition"
          >
            <Upload className="h-4 w-4" />
            Upload Excel / CSV
          </button>
        </div>
      </div>

      {mode === "students" && classes.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
          <span className="font-bold text-slate-700">
            Fallback Class (if <code>class_name</code> blank):
          </span>
          <select
            value={defaultClassId}
            onChange={(e) => setDefaultClassId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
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
          {fileName && (
            <div className="text-xs font-semibold text-emerald-800">
              Loaded: <span className="underline">{fileName}</span> ({rows.length} rows)
            </div>
          )}

          {/* Mobile Card Preview */}
          <div className="space-y-2 sm:hidden max-h-64 overflow-y-auto">
            {rows.map((r, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-slate-900">
                    #{i + 1} {r.full_name || "Missing Name"}
                  </strong>
                  <span className="font-mono text-emerald-700">{r.username || "(auto)"}</span>
                </div>
                <div className="text-slate-500">
                  {mode === "teachers" ? r.employee_code || "—" : r.admission_no || "—"} •{" "}
                  {r.password ? "Password set" : <span className="text-rose-600 font-bold">Missing password</span>}
                  {mode === "students" ? ` • ${r.class_name || "(fallback)"}` : ""}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Preview */}
          <div className="hidden sm:block max-h-56 overflow-auto rounded-2xl border border-slate-200 bg-white">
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
            <div className="flex w-full sm:w-auto gap-2">
              <button
                type="button"
                onClick={() => {
                  setRows([]);
                  setFileName("");
                }}
                className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={runBulkImport}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 disabled:opacity-60"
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
