"use client";

import React, { useMemo, useState } from "react";
import {
  User,
  CalendarCheck,
  FileSpreadsheet,
  Award,
  BookOpenCheck,
  Star,
  CreditCard,
  Sparkles,
  CheckSquare,
  Clock,
  Printer,
  Edit3,
  Save,
  Volume2,
  FileText,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PortalShell, type NavItem } from "@/components/PortalShell";
import { CloudinaryUpload } from "@/components/CloudinaryUpload";
import { computeGrade, formatCurrency } from "@/lib/utils";
import type {
  ActivityRow,
  AttendanceRow,
  DailyRoutineRow,
  DailyWorkRow,
  ExamResultRow,
  ExamRow,
  ExamTimetableRow,
  HolidayRow,
  LeaderboardEntry,
  ParentTaskCompletionRow,
  ParentTaskRow,
  Profile,
  SchoolSettings,
  SpecialDayRow,
  StarEntryRow,
  StudentFeeRow,
  StudentRow,
} from "@/lib/types";

interface Props {
  initialProfile: Profile;
  initialStudent: StudentRow;
  school: SchoolSettings;
  attendance: AttendanceRow[];
  holidays: HolidayRow[];
  exams: ExamRow[];
  timetables: ExamTimetableRow[];
  results: ExamResultRow[];
  activities: ActivityRow[];
  dailyWorks: DailyWorkRow[];
  stars: StarEntryRow[];
  leaderboard: LeaderboardEntry[];
  fees: StudentFeeRow[];
  specialDays: SpecialDayRow[];
  parentTasks: ParentTaskRow[];
  initialCompletions: ParentTaskCompletionRow[];
  routines: DailyRoutineRow[];
}

export function StudentPortalClient({
  initialProfile,
  initialStudent,
  school,
  attendance,
  holidays,
  exams,
  timetables,
  results,
  activities,
  dailyWorks,
  stars,
  leaderboard,
  fees,
  specialDays,
  parentTasks,
  initialCompletions,
  routines,
}: Props) {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState("profile");

  // Profile & editable student details
  const [profile, setProfile] = useState(initialProfile);
  const [student, setStudent] = useState(initialStudent);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: initialProfile.full_name,
    guardian_name: initialStudent.guardian_name,
    guardian_phone: initialStudent.guardian_phone,
    secondary_phone: initialStudent.secondary_phone || "",
    address: initialStudent.address || "",
    blood_group: initialStudent.blood_group || "",
    date_of_birth: initialStudent.date_of_birth || "",
    photo_url: initialStudent.photo_url || initialProfile.avatar_url || "",
  });

  // Filters & interactive states
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [activityFilter, setActivityFilter] = useState<string>("all");
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || "");
  const [hallTicketExamId, setHallTicketExamId] = useState<string | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<"class" | "school">("class");
  const [completions, setCompletions] = useState<ParentTaskCompletionRow[]>(initialCompletions);
  const [taskNotes, setTaskNotes] = useState<Record<string, string>>({});

  const totalStars = useMemo(
    () => stars.reduce((sum, s) => sum + s.stars, 0),
    [stars]
  );

  const attendanceStats = useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present").length;
    const late = attendance.filter((a) => a.status === "late").length;
    const absent = attendance.filter((a) => a.status === "absent").length;
    const excused = attendance.filter((a) => a.status === "excused").length;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    return { total, present, late, absent, excused, pct };
  }, [attendance]);

  const feeStats = useMemo(() => {
    const total = fees.reduce((s, f) => s + Number(f.amount), 0);
    const paid = fees.filter((f) => f.is_paid).reduce((s, f) => s + Number(f.amount), 0);
    return { total, paid, pending: Math.max(0, total - paid) };
  }, [fees]);

  const subjectsInDailyWorks = useMemo(() => {
    const map = new Map<string, string>();
    dailyWorks.forEach((w) => {
      if (w.subjects) map.set(w.subject_id, w.subjects.name);
    });
    return Array.from(map.entries());
  }, [dailyWorks]);

  const filteredDailyWorks = useMemo(() => {
    if (subjectFilter === "all") return dailyWorks;
    return dailyWorks.filter((w) => w.subject_id === subjectFilter);
  }, [dailyWorks, subjectFilter]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === "all") return activities;
    return activities.filter((a) => a.category === activityFilter);
  }, [activities, activityFilter]);

  const filteredLeaderboard = useMemo(() => {
    if (leaderboardScope === "class" && student.class_id) {
      return leaderboard.filter((l) => l.class_id === student.class_id);
    }
    return leaderboard;
  }, [leaderboard, leaderboardScope, student.class_id]);

  const visibleRoutines = useMemo(() => {
    const classSpecific = routines.filter((r) => r.class_id === student.class_id);
    if (classSpecific.length > 0) return classSpecific;
    return routines.filter((r) => !r.class_id);
  }, [routines, student.class_id]);

  const navItems: NavItem[] = [
    { id: "profile", label: "Student Details", icon: User },
    { id: "attendance", label: "Attendance", icon: CalendarCheck, badge: `${attendanceStats.pct}%` },
    { id: "exams", label: "Exams & Hall Ticket", icon: FileSpreadsheet },
    { id: "activities", label: "Works & Achievements", icon: Award, badge: activities.length },
    { id: "daily-works", label: "Daily Works & Voice", icon: BookOpenCheck, badge: dailyWorks.length },
    { id: "stars", label: "Star & Leader Board", icon: Star, badge: `${totalStars}★` },
    { id: "fees", label: "Fees & Receipts", icon: CreditCard },
    { id: "special-days", label: "Special Days", icon: Sparkles },
    { id: "parent-tasks", label: "Parents Task", icon: CheckSquare },
    { id: "routine", label: "Daily Routine", icon: Clock },
  ];

  async function saveStudentDetails(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const { error: pErr } = await supabase
        .from("profiles")
        .update({
          full_name: editForm.full_name.trim(),
          phone: editForm.guardian_phone.trim(),
          avatar_url: editForm.photo_url || null,
        })
        .eq("id", profile.id);
      if (pErr) throw pErr;

      const { error: sErr } = await supabase
        .from("students")
        .update({
          guardian_name: editForm.guardian_name.trim(),
          guardian_phone: editForm.guardian_phone.trim(),
          secondary_phone: editForm.secondary_phone.trim() || null,
          address: editForm.address.trim() || null,
          blood_group: editForm.blood_group.trim() || null,
          date_of_birth: editForm.date_of_birth || null,
          photo_url: editForm.photo_url || null,
        })
        .eq("id", student.id);
      if (sErr) throw sErr;

      setProfile({
        ...profile,
        full_name: editForm.full_name.trim(),
        phone: editForm.guardian_phone.trim(),
        avatar_url: editForm.photo_url || null,
      });
      setStudent({
        ...student,
        guardian_name: editForm.guardian_name.trim(),
        guardian_phone: editForm.guardian_phone.trim(),
        secondary_phone: editForm.secondary_phone.trim() || null,
        address: editForm.address.trim() || null,
        blood_group: editForm.blood_group.trim() || null,
        date_of_birth: editForm.date_of_birth || null,
        photo_url: editForm.photo_url || null,
      });
      setEditingProfile(false);
      setProfileMsg("Student details updated successfully.");
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Could not update details.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function toggleParentTask(task: ParentTaskRow) {
    const existing = completions.find((c) => c.task_id === task.id);
    const nextDone = !(existing?.completed ?? false);
    const note = taskNotes[task.id] ?? existing?.parent_note ?? "";

    const { data, error } = await supabase
      .from("parent_task_completions")
      .upsert(
        {
          task_id: task.id,
          student_id: student.id,
          completed: nextDone,
          parent_note: note || null,
          completed_at: new Date().toISOString(),
        },
        { onConflict: "task_id,student_id" }
      )
      .select("*")
      .single();

    if (!error && data) {
      setCompletions((prev) => [
        ...prev.filter((c) => c.task_id !== task.id),
        data as ParentTaskCompletionRow,
      ]);
    }
  }

  const hallTicketExam = exams.find((e) => e.id === hallTicketExamId) || null;
  const hallTicketRows = hallTicketExam
    ? timetables.filter((t) => t.exam_id === hallTicketExam.id)
    : [];

  return (
    <PortalShell
      profile={profile}
      portalTitle="Student & Parent Portal"
      portalBadge={`Adm: ${student.admission_no}`}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* Quick Summary Cards */}
      <div className="no-print mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Attendance</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700">
            {attendanceStats.pct}%
          </div>
          <div className="text-[11px] text-slate-500">
            {attendanceStats.present} Present / {attendanceStats.total} Days
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Total Stars</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-500">{totalStars} ★</div>
          <div className="text-[11px] text-slate-500">{stars.length} awards</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Pending Fees</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {formatCurrency(feeStats.pending)}
          </div>
          <div className="text-[11px] text-slate-500">
            Paid: {formatCurrency(feeStats.paid)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Class</div>
          <div className="mt-1 truncate text-base font-extrabold text-emerald-950">
            {student.classes?.name || "Unassigned"}
          </div>
          <div className="truncate text-[11px] text-slate-500">
            Hifz: {student.hifz_level || "Amma Juz"}
          </div>
        </div>
      </div>

      {/* 1. STUDENT PROFILE & EDIT */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {student.photo_url || profile.avatar_url ? (
                  <img
                    src={student.photo_url || profile.avatar_url || ""}
                    alt={profile.full_name}
                    className="h-20 w-20 rounded-2xl object-cover ring-4 ring-emerald-50"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-100 text-2xl font-extrabold text-emerald-800">
                    {profile.full_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-xl font-extrabold text-slate-900">
                    {profile.full_name}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      Adm No: {student.admission_no}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                      {student.classes?.name || "No Class"}
                    </span>
                    {student.roll_no && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                        Roll #{student.roll_no}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingProfile((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
              >
                <Edit3 className="h-4 w-4" />
                {editingProfile ? "Cancel Editing" : "Edit Details"}
              </button>
            </div>

            {profileMsg && (
              <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                {profileMsg}
              </div>
            )}

            {!editingProfile ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Guardian Name</div>
                  <div className="mt-1 font-bold text-slate-900">{student.guardian_name}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Guardian Phone</div>
                  <div className="mt-1 font-bold text-slate-900">{student.guardian_phone}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Secondary Phone</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {student.secondary_phone || "—"}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Date of Birth</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {student.date_of_birth || "—"}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Blood Group</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {student.blood_group || "—"}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-500">Class Teacher</div>
                  <div className="mt-1 font-bold text-slate-900">
                    {student.classes?.teachers?.profiles?.full_name || "Not assigned"}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 sm:col-span-2 lg:col-span-3">
                  <div className="text-xs font-semibold text-slate-500">Home Address</div>
                  <div className="mt-1 font-medium text-slate-800">{student.address || "—"}</div>
                </div>
              </div>
            ) : (
              <form onSubmit={saveStudentDetails} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Student Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.full_name}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Guardian Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.guardian_name}
                      onChange={(e) => setEditForm({ ...editForm, guardian_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Guardian Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={editForm.guardian_phone}
                      onChange={(e) => setEditForm({ ...editForm, guardian_phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Secondary Phone
                    </label>
                    <input
                      type="tel"
                      value={editForm.secondary_phone}
                      onChange={(e) =>
                        setEditForm({ ...editForm, secondary_phone: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Blood Group
                    </label>
                    <input
                      type="text"
                      value={editForm.blood_group}
                      onChange={(e) => setEditForm({ ...editForm, blood_group: e.target.value })}
                      placeholder="e.g. O+"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-600">Address</label>
                    <textarea
                      rows={2}
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-slate-600">
                      Student Photo (Cloudinary)
                    </label>
                    <CloudinaryUpload
                      folder="swafwathul-quran/students"
                      resourceType="image"
                      accept="image/*"
                      label="Upload Student Photo"
                      currentUrl={editForm.photo_url}
                      onUploaded={(res) => setEditForm({ ...editForm, photo_url: res.url })}
                      onClear={() => setEditForm({ ...editForm, photo_url: "" })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingProfile ? "Saving..." : "Save Student Details"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2. ATTENDANCE & HOLIDAYS */}
      {activeTab === "attendance" && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-100">
              <div className="text-xs font-bold text-emerald-800">Present</div>
              <div className="text-2xl font-extrabold text-emerald-950">
                {attendanceStats.present}
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 p-4 border border-amber-100">
              <div className="text-xs font-bold text-amber-800">Late</div>
              <div className="text-2xl font-extrabold text-amber-950">{attendanceStats.late}</div>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4 border border-rose-100">
              <div className="text-xs font-bold text-rose-800">Absent</div>
              <div className="text-2xl font-extrabold text-rose-950">{attendanceStats.absent}</div>
            </div>
            <div className="rounded-2xl bg-sky-50 p-4 border border-sky-100">
              <div className="text-xs font-bold text-sky-800">Excused</div>
              <div className="text-2xl font-extrabold text-sky-950">{attendanceStats.excused}</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
                Attendance Register History
              </h3>
              {attendance.length === 0 ? (
                <p className="text-sm text-slate-500">No attendance records marked yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {attendance.map((row) => {
                    const badgeColor =
                      row.status === "present"
                        ? "bg-emerald-100 text-emerald-800"
                        : row.status === "late"
                          ? "bg-amber-100 text-amber-800"
                          : row.status === "excused"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-rose-100 text-rose-800";
                    return (
                      <div key={row.id} className="flex items-center justify-between py-3 text-sm">
                        <div>
                          <div className="font-semibold text-slate-900">
                            {new Date(row.attendance_date).toLocaleDateString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          {row.remarks && (
                            <div className="text-xs text-slate-500">{row.remarks}</div>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${badgeColor}`}
                        >
                          {row.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-amber-600" />
                School Holidays
              </h3>
              {holidays.length === 0 ? (
                <p className="text-sm text-slate-500">No holidays marked.</p>
              ) : (
                <div className="space-y-3">
                  {holidays.map((h) => (
                    <div key={h.id} className="rounded-2xl bg-amber-50/70 border border-amber-100 p-3">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                        <span>{h.holiday_type}</span>
                        <span>{h.holiday_date}</span>
                      </div>
                      <div className="mt-1 font-semibold text-slate-900 text-sm">{h.title}</div>
                      {h.description && (
                        <div className="text-xs text-slate-600 mt-0.5">{h.description}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. EXAMS: TIMETABLE, PUBLISHED RESULTS & AUTO-GENERATED HALL TICKET */}
      {activeTab === "exams" && (
        <div className="space-y-6">
          {hallTicketExam ? (
            <div className="rounded-3xl border-2 border-emerald-800 bg-white p-8 shadow-lg">
              <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <button
                  type="button"
                  onClick={() => setHallTicketExamId(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  ← Back to Exams
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save Hall Ticket PDF
                </button>
              </div>

              {/* Printable Hall Ticket Header */}
              <div className="border-b-2 border-emerald-900 pb-4 text-center">
                <p className="font-arabic text-lg text-emerald-800">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <h2 className="font-display text-2xl font-extrabold uppercase text-emerald-950">
                  {school.school_name || "Swafwathul Quran"}
                </h2>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  {school.subtitle || "Al Birr Islamic School"} • {school.academic_year}
                </p>
                <div className="mt-2 inline-block rounded-full bg-emerald-900 px-5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Examination Hall Ticket — {hallTicketExam.title}
                </div>
              </div>

              {/* Student Details Row */}
              <div className="mt-6 grid gap-4 sm:grid-cols-12 items-center">
                <div className="sm:col-span-9 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Student Name</span>
                    <strong className="text-slate-900">{profile.full_name}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Admission No</span>
                    <strong className="text-slate-900">{student.admission_no}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Class</span>
                    <strong className="text-slate-900">{student.classes?.name || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Roll Number</span>
                    <strong className="text-slate-900">{student.roll_no || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Guardian</span>
                    <strong className="text-slate-900">{student.guardian_name}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Hall Ticket Code</span>
                    <strong className="font-mono text-emerald-800">
                      HT-{student.admission_no}-{hallTicketExam.id.slice(0, 6).toUpperCase()}
                    </strong>
                  </div>
                </div>
                <div className="sm:col-span-3 flex justify-center">
                  {student.photo_url || profile.avatar_url ? (
                    <img
                      src={student.photo_url || profile.avatar_url || ""}
                      alt={profile.full_name}
                      className="h-28 w-24 rounded-xl border-2 border-slate-300 object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-24 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-xs text-slate-400">
                      Photo
                    </div>
                  )}
                </div>
              </div>

              {/* Exam Timetable on Hall Ticket */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-left text-xs">
                  <thead className="bg-emerald-50 text-emerald-950">
                    <tr>
                      <th className="border border-slate-300 px-3 py-2">Date</th>
                      <th className="border border-slate-300 px-3 py-2">Time</th>
                      <th className="border border-slate-300 px-3 py-2">Subject</th>
                      <th className="border border-slate-300 px-3 py-2">Room / Hall</th>
                      <th className="border border-slate-300 px-3 py-2">Invigilator Sign</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hallTicketRows.map((tt) => (
                      <tr key={tt.id}>
                        <td className="border border-slate-300 px-3 py-2 font-semibold">
                          {tt.exam_date}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          {tt.start_time} – {tt.end_time}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-bold">
                          {tt.subjects?.name}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">{tt.room || "Main Hall"}</td>
                        <td className="border border-slate-300 px-3 py-2" />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-600">
                <p className="max-w-md">
                  <strong>Instructions:</strong>{" "}
                  {hallTicketExam.instructions || school.hall_ticket_note}
                </p>
                <div className="text-center">
                  <div className="mb-1 h-8 w-40 border-b border-slate-400" />
                  <div className="font-bold text-slate-900">
                    {school.principal_name || "Principal"}
                  </div>
                  <div>Controller of Examinations</div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Exam Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase text-slate-500">Select Exam:</span>
                  {exams.length === 0 ? (
                    <span className="text-sm text-slate-500">No exams published yet.</span>
                  ) : (
                    exams.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExamId(ex.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                          selectedExamId === ex.id
                            ? "bg-emerald-700 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {ex.title}
                      </button>
                    ))
                  )}
                </div>

                {selectedExamId &&
                  exams.find((e) => e.id === selectedExamId)?.hall_ticket_enabled && (
                    <button
                      type="button"
                      onClick={() => setHallTicketExamId(selectedExamId)}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 shadow-sm hover:bg-amber-300"
                    >
                      <Printer className="h-4 w-4" />
                      Download Auto Hall Ticket
                    </button>
                  )}
              </div>

              {/* Exam Time Table */}
              {selectedExamId && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
                    Exam Time Table
                  </h3>
                  {timetables.filter((t) => t.exam_id === selectedExamId).length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Time table for this exam has not been added for your class yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                          <tr>
                            <th className="py-2.5 pr-4">Date</th>
                            <th className="py-2.5 pr-4">Subject</th>
                            <th className="py-2.5 pr-4">Time</th>
                            <th className="py-2.5 pr-4">Room</th>
                            <th className="py-2.5">Max Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {timetables
                            .filter((t) => t.exam_id === selectedExamId)
                            .map((tt) => (
                              <tr key={tt.id}>
                                <td className="py-3 pr-4 font-semibold">{tt.exam_date}</td>
                                <td className="py-3 pr-4 font-bold text-emerald-900">
                                  {tt.subjects?.name}
                                </td>
                                <td className="py-3 pr-4">
                                  {tt.start_time} – {tt.end_time}
                                </td>
                                <td className="py-3 pr-4">{tt.room || "Hall"}</td>
                                <td className="py-3">{tt.max_marks}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Exam Results (Only visible when published) */}
              {selectedExamId && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-slate-900">Exam Results</h3>
                    {exams.find((e) => e.id === selectedExamId)?.is_results_published && (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Printer className="h-3.5 w-3.5" /> Print Result
                      </button>
                    )}
                  </div>

                  {!exams.find((e) => e.id === selectedExamId)?.is_results_published ? (
                    <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
                      Results for this exam have not been published yet. Check back soon!
                    </div>
                  ) : results.filter((r) => r.exam_id === selectedExamId).length === 0 ? (
                    <p className="text-sm text-slate-500">No marks recorded yet.</p>
                  ) : (
                    (() => {
                      const examRes = results.filter((r) => r.exam_id === selectedExamId);
                      const sumObt = examRes.reduce(
                        (s, r) => s + (r.is_absent ? 0 : Number(r.marks_obtained || 0)),
                        0
                      );
                      const sumMax = examRes.reduce((s, r) => s + Number(r.max_marks || 0), 0);
                      const overallPct = sumMax > 0 ? Math.round((sumObt / sumMax) * 100) : 0;

                      return (
                        <div className="space-y-4">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                <tr>
                                  <th className="py-2.5 pr-4">Subject</th>
                                  <th className="py-2.5 pr-4">Marks</th>
                                  <th className="py-2.5 pr-4">Max</th>
                                  <th className="py-2.5 pr-4">Grade</th>
                                  <th className="py-2.5">Remarks</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {examRes.map((r) => (
                                  <tr key={r.id}>
                                    <td className="py-3 pr-4 font-bold text-slate-900">
                                      {r.subjects?.name}
                                    </td>
                                    <td className="py-3 pr-4 font-semibold">
                                      {r.is_absent ? (
                                        <span className="text-rose-600">Absent</span>
                                      ) : (
                                        r.marks_obtained
                                      )}
                                    </td>
                                    <td className="py-3 pr-4">{r.max_marks}</td>
                                    <td className="py-3 pr-4">
                                      <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                                        {r.grade ||
                                          computeGrade(
                                            Number(r.marks_obtained || 0),
                                            Number(r.max_marks || 100)
                                          )}
                                      </span>
                                    </td>
                                    <td className="py-3 text-xs text-slate-600">
                                      {r.remarks || "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="flex flex-wrap items-center justify-between rounded-2xl bg-emerald-900 px-5 py-3 text-white">
                            <span className="text-sm font-semibold">
                              Total Score: <strong>{sumObt}</strong> / {sumMax}
                            </span>
                            <span className="text-sm font-extrabold text-amber-300">
                              Percentage: {overallPct}% ({computeGrade(sumObt, sumMax)})
                            </span>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 4. ACTIVITIES (WORKS, ACHIEVEMENTS & OUT OF FOCUS) */}
      {activeTab === "activities" && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              "all",
              "Academic",
              "Quran & Hifz",
              "Achievement",
              "Co-Curricular",
              "Character & Akhlaq",
              "Out of Focus",
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActivityFilter(cat)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  activityFilter === cat
                    ? "bg-emerald-700 text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {cat === "all" ? "All Activities" : cat}
              </button>
            ))}
          </div>

          {filteredActivities.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No activity entries in this category yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredActivities.map((act) => {
                const isFocusAlert = act.category === "Out of Focus";
                return (
                  <div
                    key={act.id}
                    className={`rounded-3xl border bg-white p-5 shadow-sm ${
                      isFocusAlert ? "border-amber-300 bg-amber-50/30" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold ${
                          isFocusAlert
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {isFocusAlert && <AlertTriangle className="h-3 w-3" />}
                        {act.category}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{act.activity_date}</span>
                    </div>
                    <h4 className="font-display mt-3 text-base font-bold text-slate-900">
                      {act.title}
                    </h4>
                    {act.description && (
                      <p className="mt-1.5 text-sm text-slate-600">{act.description}</p>
                    )}
                    {act.media_url && (
                      <div className="mt-3">
                        {act.media_type === "image" ? (
                          <img
                            src={act.media_url}
                            alt={act.title}
                            className="max-h-56 w-full rounded-2xl object-cover"
                          />
                        ) : (
                          <a
                            href={act.media_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-slate-200"
                          >
                            <FileText className="h-4 w-4" /> View Attachment
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. DAILY WORKS (SUBJECTS, MEDIA & VOICE) */}
      {activeTab === "daily-works" && (
        <div className="space-y-5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSubjectFilter("all")}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
                subjectFilter === "all"
                  ? "bg-emerald-700 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              All Subjects
            </button>
            {subjectsInDailyWorks.map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubjectFilter(id)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
                  subjectFilter === id
                    ? "bg-emerald-700 text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          {filteredDailyWorks.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No daily works posted for your class yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDailyWorks.map((work) => (
                <div
                  key={work.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-900">
                        {work.subjects?.name}
                      </span>
                      {work.teachers?.profiles?.full_name && (
                        <span className="text-xs text-slate-500">
                          by {work.teachers.profiles.full_name}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Posted: {work.work_date}
                      {work.due_date ? ` • Due: ${work.due_date}` : ""}
                    </div>
                  </div>

                  <h4 className="font-display text-lg font-bold text-slate-900">{work.title}</h4>
                  {work.description && (
                    <p className="whitespace-pre-line text-sm text-slate-700">{work.description}</p>
                  )}

                  {work.voice_url && (
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Volume2 className="h-4 w-4" />
                        Teacher Voice Instruction / Recitation
                      </div>
                      <audio controls src={work.voice_url} className="w-full max-w-md h-10" />
                    </div>
                  )}

                  {Array.isArray(work.attachments) && work.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {work.attachments.map((att, idx) =>
                        att.type === "image" ? (
                          <a key={idx} href={att.url} target="_blank" rel="noreferrer">
                            <img
                              src={att.url}
                              alt={att.name}
                              className="h-28 w-36 rounded-xl border border-slate-200 object-cover hover:opacity-90"
                            />
                          </a>
                        ) : att.type === "video" ? (
                          <video
                            key={idx}
                            controls
                            src={att.url}
                            className="max-h-52 rounded-xl border border-slate-200"
                          />
                        ) : (
                          <a
                            key={idx}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-slate-100"
                          >
                            <FileText className="h-4 w-4" />
                            {att.name || "Open Attachment"}
                          </a>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. STAR BOARD & LEADER BOARD */}
      {activeTab === "stars" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                Leaderboard
              </h3>
              <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setLeaderboardScope("class")}
                  className={`rounded-lg px-3 py-1 ${
                    leaderboardScope === "class" ? "bg-white text-emerald-900 shadow-sm" : "text-slate-600"
                  }`}
                >
                  My Class
                </button>
                <button
                  type="button"
                  onClick={() => setLeaderboardScope("school")}
                  className={`rounded-lg px-3 py-1 ${
                    leaderboardScope === "school" ? "bg-white text-emerald-900 shadow-sm" : "text-slate-600"
                  }`}
                >
                  Whole School
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredLeaderboard.map((row, idx) => {
                const isMe = row.student_id === student.id;
                return (
                  <div
                    key={row.student_id}
                    className={`flex items-center justify-between rounded-2xl border p-3 ${
                      isMe
                        ? "border-emerald-300 bg-emerald-50"
                        : "border-slate-100 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ${
                          idx === 0
                            ? "bg-amber-400 text-emerald-950"
                            : idx === 1
                              ? "bg-slate-300 text-slate-900"
                              : idx === 2
                                ? "bg-amber-700 text-white"
                                : "bg-white text-slate-600 border border-slate-200"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {row.full_name} {isMe && <span className="text-emerald-700">(You)</span>}
                        </div>
                        <div className="text-xs text-slate-500">{row.class_name || "—"}</div>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                      {row.total_stars} ★
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
              My Star History ({totalStars} ★)
            </h3>
            {stars.length === 0 ? (
              <p className="text-sm text-slate-500">No star awards recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {stars.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          {st.category}
                        </span>
                        <span className="text-xs text-slate-500">{st.awarded_date}</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">{st.reason}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                        st.stars >= 0
                          ? "bg-amber-400 text-emerald-950"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {st.stars >= 0 ? `+${st.stars}` : st.stars} ★
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. FEES DETAILS */}
      {activeTab === "fees" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Fee &amp; Payment Status
              </h3>
              <p className="text-xs text-slate-500">
                Updated directly by Super Admin Cash Management
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" /> Print Fee Statement
            </button>
          </div>

          {fees.length === 0 ? (
            <p className="text-sm text-slate-500">No fee items assigned yet.</p>
          ) : (
            <>
              <div className="space-y-3 sm:hidden">
                {fees.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-slate-900">{f.title}</div>
                        <div className="text-xs text-slate-500">Due: {f.due_date || "—"}</div>
                      </div>
                      {f.is_paid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Paid
                        </span>
                      ) : (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                          Unpaid
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/70">
                      <strong className="text-base text-slate-900">
                        {formatCurrency(f.amount)}
                      </strong>
                      <span className="text-slate-600">
                        {f.is_paid
                          ? `${f.payment_method || "Cash"}${f.receipt_no ? ` • #${f.receipt_no}` : ""}`
                          : f.notes || "Pending at school office"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Term / Fee Title</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Due Date</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Receipt / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fees.map((f) => (
                    <tr key={f.id}>
                      <td className="py-3 pr-4 font-bold text-slate-900">{f.title}</td>
                      <td className="py-3 pr-4 font-semibold">{formatCurrency(f.amount)}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{f.due_date || "—"}</td>
                      <td className="py-3 pr-4">
                        {f.is_paid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Paid
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-100 px-3 py-0.5 text-xs font-bold text-rose-800">
                            Unpaid
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-xs text-slate-600">
                        {f.is_paid
                          ? `${f.payment_method || "Cash"}${f.receipt_no ? ` • #${f.receipt_no}` : ""}`
                          : f.notes || "Pending at school office"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* 8. SPECIAL DAYS */}
      {activeTab === "special-days" && (
        <div className="grid gap-4 md:grid-cols-2">
          {specialDays.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              No special days added yet.
            </div>
          ) : (
            specialDays.map((sd) => (
              <div
                key={sd.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
              >
                {sd.banner_url && (
                  <img src={sd.banner_url} alt={sd.title} className="h-44 w-full object-cover" />
                )}
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                      {sd.category}
                    </span>
                    <span className="font-semibold text-emerald-700">{sd.event_date}</span>
                  </div>
                  <h4 className="font-display mt-2 text-lg font-bold text-slate-900">{sd.title}</h4>
                  {sd.description && (
                    <p className="mt-1.5 text-sm text-slate-600">{sd.description}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 9. PARENTS TASK */}
      {activeTab === "parent-tasks" && (
        <div className="space-y-4">
          {parentTasks.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              No parent tasks assigned right now.
            </div>
          ) : (
            parentTasks.map((task) => {
              const comp = completions.find((c) => c.task_id === task.id);
              const done = comp?.completed ?? false;
              return (
                <div
                  key={task.id}
                  className={`rounded-3xl border bg-white p-5 shadow-sm transition ${
                    done ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                          {task.classes?.name || "All School"}
                        </span>
                        {task.due_date && (
                          <span className="text-slate-500">Due: {task.due_date}</span>
                        )}
                      </div>
                      <h4 className="font-display text-base font-bold text-slate-900">
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-sm text-slate-600">{task.description}</p>
                      )}
                      {task.attachment_url && (
                        <a
                          href={task.attachment_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 underline pt-1"
                        >
                          View Task Attachment
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleParentTask(task)}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        done
                          ? "bg-emerald-700 text-white"
                          : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {done ? "Completed ✓" : "Mark Completed"}
                    </button>
                  </div>

                  <div className="mt-3">
                    <input
                      type="text"
                      value={taskNotes[task.id] ?? comp?.parent_note ?? ""}
                      onChange={(e) =>
                        setTaskNotes((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder="Optional parent note (saved when you toggle status)..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 10. DAILY ROUTINE */}
      {activeTab === "routine" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
            Daily School Routine
          </h3>
          {visibleRoutines.length === 0 ? (
            <p className="text-sm text-slate-500">No daily routine items configured yet.</p>
          ) : (
            visibleRoutines.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4"
              >
                <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-900">
                  {r.time_slot}
                </span>
                <div>
                  <div className="font-bold text-slate-900">{r.title}</div>
                  {r.description && <p className="mt-0.5 text-xs text-slate-600">{r.description}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </PortalShell>
  );
}
