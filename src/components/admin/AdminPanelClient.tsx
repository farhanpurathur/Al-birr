"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Users,
  CalendarCheck,
  CalendarOff,
  FileSpreadsheet,
  Award,
  BookOpenCheck,
  Star,
  Sparkles,
  CheckSquare,
  Clock,
  Lock,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  Search,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PortalShell, type NavItem } from "@/components/PortalShell";
import { CloudinaryUpload } from "@/components/CloudinaryUpload";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { BulkImportPanel } from "@/components/BulkImportPanel";
import { StudentDetailModal } from "@/components/StudentDetailModal";
import { computeGrade, getSchoolTodayISO } from "@/lib/utils";
import type {
  ActivityRow,
  AttachmentItem,
  AttendanceRow,
  ClassRow,
  DailyRoutineRow,
  DailyWorkRow,
  ExamRow,
  ExamTimetableRow,
  HolidayRow,
  LeaderboardEntry,
  ParentTaskRow,
  Profile,
  SpecialDayRow,
  StarEntryRow,
  StudentRow,
  SubjectRow,
  TeacherAssignment,
  TeacherRow,
} from "@/lib/types";

interface Props {
  profile: Profile;
  currentTeacher: TeacherRow | null;
  classes: ClassRow[];
  subjects: SubjectRow[];
  assignments: TeacherAssignment[];
  initialStudents: StudentRow[];
  initialHolidays: HolidayRow[];
  initialExams: ExamRow[];
  initialTimetables: ExamTimetableRow[];
  initialActivities: ActivityRow[];
  initialDailyWorks: DailyWorkRow[];
  initialStars: StarEntryRow[];
  initialLeaderboard: LeaderboardEntry[];
  initialSpecialDays: SpecialDayRow[];
  initialParentTasks: ParentTaskRow[];
  taskCompletions: Array<{ task_id: string; completed: boolean }>;
  initialRoutines: DailyRoutineRow[];
}

export function AdminPanelClient({
  profile,
  currentTeacher,
  classes,
  subjects,
  assignments,
  initialStudents,
  initialHolidays,
  initialExams,
  initialTimetables,
  initialActivities,
  initialDailyWorks,
  initialStars,
  initialLeaderboard,
  initialSpecialDays,
  initialParentTasks,
  taskCompletions,
  initialRoutines,
}: Props) {
  const supabase = createClient();
  const isSuper = profile.role === "super_admin";
  const schoolToday = getSchoolTodayISO();

  const [activeTab, setActiveTab] = useState("attendance");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [viewingStudent, setViewingStudent] = useState<StudentRow | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState("all");

  // Core state
  const [students, setStudents] = useState(initialStudents);
  const [holidays, setHolidays] = useState(initialHolidays);
  const [exams, setExams] = useState(initialExams);
  const [timetables, setTimetables] = useState(initialTimetables);
  const [activities, setActivities] = useState(initialActivities);
  const [dailyWorks, setDailyWorks] = useState(initialDailyWorks);
  const [stars, setStars] = useState(initialStars);
  const [leaderboard, setLeaderboard] = useState(initialLeaderboard);
  const [specialDays, setSpecialDays] = useState(initialSpecialDays);
  const [parentTasks, setParentTasks] = useState(initialParentTasks);
  const [routines, setRoutines] = useState(initialRoutines);

  // Class teacher check: teachers can add/edit students ONLY in classes where they are class teacher
  const myClassTeacherClasses = useMemo(() => {
    if (isSuper) return classes;
    if (!currentTeacher) return [];
    return classes.filter((c) => c.class_teacher_id === currentTeacher.id);
  }, [classes, currentTeacher, isSuper]);

  // Subject assignments for current teacher (for Daily Works)
  const myWorkOptions = useMemo(() => {
    if (isSuper) {
      const all: Array<{ class_id: string; subject_id: string; label: string }> = [];
      classes.forEach((c) => {
        subjects
          .filter((s) => s.class_id === c.id || !s.class_id)
          .forEach((s) => {
            all.push({ class_id: c.id, subject_id: s.id, label: `${c.name} — ${s.name}` });
          });
      });
      return all;
    }
    const opts = new Map<string, { class_id: string; subject_id: string; label: string }>();
    assignments
      .filter((a) => a.teacher_id === currentTeacher?.id)
      .forEach((a) => {
        const key = `${a.class_id}:${a.subject_id}`;
        opts.set(key, {
          class_id: a.class_id,
          subject_id: a.subject_id,
          label: `${a.classes?.name || "Class"} — ${a.subjects?.name || "Subject"}`,
        });
      });
    // Also allow class teacher for their own class subjects
    myClassTeacherClasses.forEach((c) => {
      subjects
        .filter((s) => s.class_id === c.id || !s.class_id)
        .forEach((s) => {
          const key = `${c.id}:${s.id}`;
          if (!opts.has(key)) {
            opts.set(key, {
              class_id: c.id,
              subject_id: s.id,
              label: `${c.name} — ${s.name} (Class Teacher)`,
            });
          }
        });
    });
    return Array.from(opts.values());
  }, [isSuper, classes, subjects, assignments, currentTeacher, myClassTeacherClasses]);

  // Attendance state
  const [attClassId, setAttClassId] = useState(classes[0]?.id || "");
  const [attDate, setAttDate] = useState(schoolToday);
  const [attMap, setAttMap] = useState<Record<string, "present" | "absent" | "late" | "excused">>({});
  const [attRemarks, setAttRemarks] = useState<Record<string, string>>({});
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [savingAtt, setSavingAtt] = useState(false);

  const canEditSelectedAttendance = isSuper || attDate === schoolToday;
  const holidayOnAttDate = holidays.find((h) => h.holiday_date === attDate);

  useEffect(() => {
    if (!attClassId || !attDate) return;
    let active = true;
    async function loadAttendance() {
      setLoadingAtt(true);
      const { data } = await supabase
        .from("attendance")
        .select("*")
        .eq("class_id", attClassId)
        .eq("attendance_date", attDate);
      if (!active) return;
      const map: Record<string, "present" | "absent" | "late" | "excused"> = {};
      const rem: Record<string, string> = {};
      ((data || []) as AttendanceRow[]).forEach((row) => {
        map[row.student_id] = row.status;
        if (row.remarks) rem[row.student_id] = row.remarks;
      });
      setAttMap(map);
      setAttRemarks(rem);
      setLoadingAtt(false);
    }
    loadAttendance();
    return () => {
      active = false;
    };
  }, [attClassId, attDate, supabase]);

  async function saveAttendance() {
    if (!canEditSelectedAttendance) {
      setNotice({ type: "err", text: "Past or future attendance cannot be edited." });
      return;
    }
    setSavingAtt(true);
    setNotice(null);
    try {
      const classStudents = students.filter((s) => s.class_id === attClassId);
      const payload = classStudents.map((st) => ({
        student_id: st.id,
        class_id: attClassId,
        attendance_date: attDate,
        status: attMap[st.id] || "present",
        remarks: attRemarks[st.id] || null,
        marked_by: profile.id,
      }));
      if (payload.length === 0) throw new Error("No students in this class.");

      const { error } = await supabase
        .from("attendance")
        .upsert(payload, { onConflict: "student_id,attendance_date" });
      if (error) throw error;
      setNotice({ type: "ok", text: `Attendance saved for ${attDate}.` });
    } catch (err) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "Failed to save attendance" });
    } finally {
      setSavingAtt(false);
    }
  }

  // Student Add / Edit state (Class Teacher scoped!)
  const [stuForm, setStuForm] = useState({
    full_name: "",
    admission_no: "",
    username: "",
    roll_no: "",
    class_id: myClassTeacherClasses[0]?.id || "",
    email: "",
    password: "",
    guardian_name: "",
    guardian_phone: "",
    secondary_phone: "",
    gender: "Boy" as "Boy" | "Girl",
    date_of_birth: "",
    blood_group: "",
    address: "",
    hifz_level: "Amma Juz",
    photo_url: "",
  });
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null);
  const [savingStudent, setSavingStudent] = useState(false);

  async function handleStudentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingStudent(true);
    setNotice(null);
    try {
      if (editingStudent) {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_student",
            student_id: editingStudent.id,
            profile_id: editingStudent.profile_id,
            full_name: stuForm.full_name.trim(),
            username: stuForm.username.trim(),
            roll_no: stuForm.roll_no || null,
            class_id: stuForm.class_id || null,
            guardian_name: stuForm.guardian_name.trim(),
            guardian_phone: stuForm.guardian_phone.trim(),
            secondary_phone: stuForm.secondary_phone || null,
            gender: stuForm.gender,
            date_of_birth: stuForm.date_of_birth || null,
            blood_group: stuForm.blood_group || null,
            address: stuForm.address || null,
            hifz_level: stuForm.hifz_level || "Amma Juz",
            photo_url: stuForm.photo_url || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to update student");

        setStudents((prev) =>
          prev.map((s) => (s.id === editingStudent.id ? (json.student as StudentRow) : s))
        );
        setEditingStudent(null);
        setNotice({ type: "ok", text: "Student details updated." });
      } else {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create_student", ...stuForm }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to add student");

        const { data: fresh } = await supabase
          .from("students")
          .select("*, profiles(*), classes(*)")
          .eq("id", json.student.id)
          .single();
        if (fresh) setStudents((prev) => [...prev, fresh as unknown as StudentRow]);
        setNotice({
          type: "ok",
          text: `Student ${stuForm.username || stuForm.admission_no.toUpperCase()} added!`,
        });
      }
      setStuForm({
        full_name: "",
        admission_no: "",
        username: "",
        roll_no: "",
        class_id: myClassTeacherClasses[0]?.id || "",
        email: "",
        password: "",
        guardian_name: "",
        guardian_phone: "",
        secondary_phone: "",
        gender: "Boy",
        date_of_birth: "",
        blood_group: "",
        address: "",
        hifz_level: "Amma Juz",
        photo_url: "",
      });
    } catch (err) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "Error saving student" });
    } finally {
      setSavingStudent(false);
    }
  }

  // Holidays
  const [holForm, setHolForm] = useState({
    holiday_date: schoolToday,
    title: "",
    holiday_type: "Islamic" as HolidayRow["holiday_type"],
    description: "",
  });

  async function addHoliday(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const { data, error } = await supabase
      .from("holidays")
      .insert({ ...holForm, created_by: profile.id })
      .select("*")
      .single();
    if (error) {
      setNotice({ type: "err", text: error.message });
      return;
    }
    setHolidays((prev) => [data as HolidayRow, ...prev]);
    setHolForm({ holiday_date: schoolToday, title: "", holiday_type: "Islamic", description: "" });
    setNotice({ type: "ok", text: "Holiday marked on calendar." });
  }

  // Exams, Timetables & Results
  const [examForm, setExamForm] = useState({
    title: "",
    class_id: "",
    start_date: schoolToday,
    end_date: schoolToday,
    instructions: "Bring your Hall Ticket and writing kit 15 minutes before the exam.",
  });
  const [ttForm, setTtForm] = useState({
    exam_id: initialExams[0]?.id || "",
    class_id: classes[0]?.id || "",
    subject_id: subjects[0]?.id || "",
    exam_date: schoolToday,
    start_time: "09:30 AM",
    end_time: "11:30 AM",
    room: "Main Hall",
    max_marks: "100",
  });
  const [resExamId, setResExamId] = useState(initialExams[0]?.id || "");
  const [resClassId, setResClassId] = useState(classes[0]?.id || "");
  const [resSubjectId, setResSubjectId] = useState(subjects[0]?.id || "");
  const [marksDraft, setMarksDraft] = useState<
    Record<string, { marks: string; max: string; absent: boolean; remarks: string }>
  >({});

  useEffect(() => {
    if (!resExamId || !resClassId || !resSubjectId) return;
    let active = true;
    async function loadMarks() {
      const classStuIds = students.filter((s) => s.class_id === resClassId).map((s) => s.id);
      if (classStuIds.length === 0) {
        setMarksDraft({});
        return;
      }
      const { data } = await supabase
        .from("exam_results")
        .select("*")
        .eq("exam_id", resExamId)
        .eq("subject_id", resSubjectId)
        .in("student_id", classStuIds);
      if (!active) return;
      const next: Record<string, { marks: string; max: string; absent: boolean; remarks: string }> = {};
      (data || []).forEach((r) => {
        next[r.student_id] = {
          marks: r.marks_obtained !== null ? String(r.marks_obtained) : "",
          max: String(r.max_marks || 100),
          absent: Boolean(r.is_absent),
          remarks: r.remarks || "",
        };
      });
      setMarksDraft(next);
    }
    loadMarks();
    return () => {
      active = false;
    };
  }, [resExamId, resClassId, resSubjectId, students, supabase]);

  async function createExam(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("exams")
      .insert({
        title: examForm.title.trim(),
        class_id: examForm.class_id || null,
        start_date: examForm.start_date || null,
        end_date: examForm.end_date || null,
        instructions: examForm.instructions,
        created_by: profile.id,
      })
      .select("*, classes(name)")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    const row = data as unknown as ExamRow;
    setExams((prev) => [row, ...prev]);
    if (!ttForm.exam_id) setTtForm((f) => ({ ...f, exam_id: row.id }));
    if (!resExamId) setResExamId(row.id);
    setExamForm({ ...examForm, title: "" });
    setNotice({ type: "ok", text: "Exam created." });
  }

  async function toggleExamFlag(
    exam: ExamRow,
    field: "is_timetable_published" | "is_results_published" | "hall_ticket_enabled"
  ) {
    const nextVal = !exam[field];
    const { error } = await supabase.from("exams").update({ [field]: nextVal }).eq("id", exam.id);
    if (error) return setNotice({ type: "err", text: error.message });
    setExams((prev) => prev.map((e) => (e.id === exam.id ? { ...e, [field]: nextVal } : e)));
  }

  async function addTimetableRow(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("exam_timetables")
      .upsert(
        {
          exam_id: ttForm.exam_id,
          class_id: ttForm.class_id,
          subject_id: ttForm.subject_id,
          exam_date: ttForm.exam_date,
          start_time: ttForm.start_time,
          end_time: ttForm.end_time,
          room: ttForm.room,
          max_marks: Number(ttForm.max_marks || 100),
        },
        { onConflict: "exam_id,class_id,subject_id" }
      )
      .select("*, subjects(*), classes(*)")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setTimetables((prev) => [
      ...prev.filter((t) => t.id !== data.id),
      data as unknown as ExamTimetableRow,
    ]);
    setNotice({ type: "ok", text: "Time table entry saved." });
  }

  async function saveClassMarks() {
    const classStudents = students.filter((s) => s.class_id === resClassId);
    const rows = classStudents
      .map((st) => {
        const d = marksDraft[st.id];
        if (!d || (!d.absent && d.marks === "")) return null;
        const max = Number(d.max || 100);
        const obt = d.absent ? 0 : Number(d.marks || 0);
        return {
          exam_id: resExamId,
          student_id: st.id,
          subject_id: resSubjectId,
          marks_obtained: d.absent ? null : obt,
          max_marks: max,
          grade: d.absent ? "AB" : computeGrade(obt, max),
          is_absent: d.absent,
          remarks: d.remarks || null,
          entered_by: profile.id,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rows.length === 0) return setNotice({ type: "err", text: "Enter marks for at least one student." });
    const { error } = await supabase
      .from("exam_results")
      .upsert(rows, { onConflict: "exam_id,student_id,subject_id" });
    if (error) return setNotice({ type: "err", text: error.message });
    setNotice({ type: "ok", text: "Exam marks saved! Publish results on the exam card when ready." });
  }

  // Activities
  const [actForm, setActForm] = useState({
    student_id: initialStudents[0]?.id || "",
    category: "Achievement" as ActivityRow["category"],
    title: "",
    description: "",
    activity_date: schoolToday,
    media_url: "",
    media_type: "",
  });

  async function addActivity(e: React.FormEvent) {
    e.preventDefault();
    const stu = students.find((s) => s.id === actForm.student_id);
    const { data, error } = await supabase
      .from("activities")
      .insert({
        student_id: actForm.student_id,
        class_id: stu?.class_id || null,
        category: actForm.category,
        title: actForm.title.trim(),
        description: actForm.description.trim() || null,
        activity_date: actForm.activity_date,
        media_url: actForm.media_url || null,
        media_type: actForm.media_type || null,
        created_by: profile.id,
      })
      .select("*, students(*, profiles(full_name))")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setActivities((prev) => [data as unknown as ActivityRow, ...prev]);
    setActForm({ ...actForm, title: "", description: "", media_url: "", media_type: "" });
    setNotice({ type: "ok", text: "Activity / Achievement added." });
  }

  // Daily Works (Media & Voice!)
  const [dwOptionKey, setDwOptionKey] = useState(
    myWorkOptions[0] ? `${myWorkOptions[0].class_id}:${myWorkOptions[0].subject_id}` : ""
  );
  const [dwForm, setDwForm] = useState({
    title: "",
    description: "",
    work_date: schoolToday,
    due_date: "",
    voice_url: "",
    attachments: [] as AttachmentItem[],
  });

  async function addDailyWork(e: React.FormEvent) {
    e.preventDefault();
    const [class_id, subject_id] = dwOptionKey.split(":");
    if (!class_id || !subject_id) {
      return setNotice({ type: "err", text: "Select an assigned Class & Subject." });
    }
    const { data, error } = await supabase
      .from("daily_works")
      .insert({
        class_id,
        subject_id,
        teacher_id: currentTeacher?.id || null,
        work_date: dwForm.work_date,
        due_date: dwForm.due_date || null,
        title: dwForm.title.trim(),
        description: dwForm.description.trim() || null,
        voice_url: dwForm.voice_url || null,
        attachments: dwForm.attachments,
      })
      .select("*, classes(*), subjects(*), teachers(*, profiles(full_name))")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setDailyWorks((prev) => [data as unknown as DailyWorkRow, ...prev]);
    setDwForm({
      title: "",
      description: "",
      work_date: schoolToday,
      due_date: "",
      voice_url: "",
      attachments: [],
    });
    setNotice({ type: "ok", text: "Daily work published with media/voice!" });
  }

  // Stars
  const [starForm, setStarForm] = useState({
    student_id: initialStudents[0]?.id || "",
    stars: 5,
    category: "Quran & Hifz",
    reason: "",
  });

  async function awardStars(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("star_entries")
      .insert({
        student_id: starForm.student_id,
        stars: Number(starForm.stars),
        category: starForm.category,
        reason: starForm.reason.trim(),
        awarded_date: schoolToday,
        awarded_by: profile.id,
      })
      .select("*, students(*, profiles(full_name))")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setStars((prev) => [data as unknown as StarEntryRow, ...prev]);
    const { data: lb } = await supabase.rpc("get_leaderboard", { target_class_id: null });
    if (lb) setLeaderboard(lb as LeaderboardEntry[]);
    setStarForm({ ...starForm, reason: "" });
    setNotice({ type: "ok", text: "Stars updated on Star Board!" });
  }

  // Special Days
  const [sdForm, setSdForm] = useState({
    title: "",
    event_date: schoolToday,
    category: "Islamic",
    description: "",
    banner_url: "",
    is_public: true,
  });

  async function addSpecialDay(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("special_days")
      .insert({ ...sdForm, created_by: profile.id })
      .select("*")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setSpecialDays((prev) => [...prev, data as SpecialDayRow]);
    setSdForm({
      title: "",
      event_date: schoolToday,
      category: "Islamic",
      description: "",
      banner_url: "",
      is_public: true,
    });
    setNotice({ type: "ok", text: "Special day added." });
  }

  // Parent Tasks
  const [ptForm, setPtForm] = useState({
    title: "",
    description: "",
    class_id: "",
    due_date: "",
    attachment_url: "",
  });

  async function addParentTask(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("parent_tasks")
      .insert({
        title: ptForm.title.trim(),
        description: ptForm.description.trim() || null,
        class_id: ptForm.class_id || null,
        due_date: ptForm.due_date || null,
        attachment_url: ptForm.attachment_url || null,
        created_by: profile.id,
      })
      .select("*, classes(name)")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setParentTasks((prev) => [data as unknown as ParentTaskRow, ...prev]);
    setPtForm({ title: "", description: "", class_id: "", due_date: "", attachment_url: "" });
    setNotice({ type: "ok", text: "Parent task assigned." });
  }

  // Daily Routine
  const [rtForm, setRtForm] = useState({
    time_slot: "",
    title: "",
    description: "",
    sort_order: routines.length + 1,
  });

  async function addRoutine(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("daily_routines")
      .insert({
        time_slot: rtForm.time_slot.trim(),
        title: rtForm.title.trim(),
        description: rtForm.description.trim() || null,
        sort_order: Number(rtForm.sort_order || 1),
        created_by: profile.id,
      })
      .select("*")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setRoutines((prev) => [...prev, data as DailyRoutineRow].sort((a, b) => a.sort_order - b.sort_order));
    setRtForm({ time_slot: "", title: "", description: "", sort_order: routines.length + 2 });
    setNotice({ type: "ok", text: "Daily routine slot added." });
  }

  const navItems: NavItem[] = [
    { id: "attendance", label: "Attendance (Today)", icon: CalendarCheck },
    { id: "daily-works", label: "Daily Works & Voice", icon: BookOpenCheck },
    { id: "students", label: "Students (Class)", icon: Users },
    { id: "exams", label: "Exams & Time Table", icon: FileSpreadsheet },
    { id: "activities", label: "Works & Achievements", icon: Award },
    { id: "stars", label: "Star & Leader Board", icon: Star },
    { id: "holidays", label: "Holidays", icon: CalendarOff },
    { id: "special-days", label: "Special Days", icon: Sparkles },
    { id: "parent-tasks", label: "Parents Tasks", icon: CheckSquare },
    { id: "routine", label: "Daily Routine", icon: Clock },
  ];

  return (
    <PortalShell
      profile={profile}
      portalTitle="Teacher & Admin Panel"
      portalBadge={isSuper ? "Super Admin Mode" : currentTeacher?.employee_code || "Teacher"}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(t) => {
        setNotice(null);
        setActiveTab(t);
      }}
    >
      {notice && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold ${
            notice.type === "ok"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
              : "bg-rose-50 text-rose-800 border border-rose-200"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 1. ATTENDANCE */}
      {activeTab === "attendance" && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Class Attendance Register
                </h3>
                <p className="text-xs text-slate-500">
                  Today ({schoolToday}) can be marked &amp; edited. Past days are locked for teachers.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={attClassId}
                  onChange={(e) => setAttClassId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                />
              </div>
            </div>

            {!canEditSelectedAttendance && (
              <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-bold text-amber-900">
                <Lock className="h-4 w-4 shrink-0" />
                Read-Only History: Only Today&apos;s attendance ({schoolToday}) can be added or edited.
              </div>
            )}

            {holidayOnAttDate && (
              <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-xs font-bold text-sky-900">
                Holiday Marked: {holidayOnAttDate.title} ({holidayOnAttDate.holiday_type})
              </div>
            )}

            {loadingAtt ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading attendance...
              </div>
            ) : (
              <>
                {canEditSelectedAttendance && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next: Record<string, "present"> = {};
                        students
                          .filter((s) => s.class_id === attClassId)
                          .forEach((s) => (next[s.id] = "present"));
                        setAttMap(next);
                      }}
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      Mark All Present
                    </button>
                    <button
                      type="button"
                      disabled={savingAtt}
                      onClick={saveAttendance}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingAtt ? "Saving..." : "Save Attendance"}
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-100">
                  {students
                    .filter((s) => s.class_id === attClassId)
                    .map((st) => {
                      const status = attMap[st.id] || "present";
                      return (
                        <div
                          key={st.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div>
                            <div className="font-bold text-sm text-slate-900">
                              {st.profiles?.full_name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {st.admission_no} {st.roll_no ? `• Roll #${st.roll_no}` : ""}
                            </div>
                          </div>

                          <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:items-center gap-2">
                            <div className="grid grid-cols-4 sm:flex items-center gap-1.5">
                              {(["present", "late", "absent", "excused"] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={!canEditSelectedAttendance}
                                  onClick={() => setAttMap((m) => ({ ...m, [st.id]: opt }))}
                                  className={`min-h-[38px] rounded-xl px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold capitalize transition disabled:opacity-60 ${
                                    status === opt
                                      ? opt === "present"
                                        ? "bg-emerald-700 text-white"
                                        : opt === "late"
                                          ? "bg-amber-400 text-emerald-950"
                                          : opt === "excused"
                                            ? "bg-sky-600 text-white"
                                            : "bg-rose-600 text-white"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              disabled={!canEditSelectedAttendance}
                              placeholder="Remark (opt)"
                              value={attRemarks[st.id] || ""}
                              onChange={(e) =>
                                setAttRemarks((r) => ({ ...r, [st.id]: e.target.value }))
                              }
                              className="w-full sm:w-32 rounded-xl border border-slate-200 px-3 py-2 sm:py-1.5 text-xs disabled:bg-slate-50"
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2. DAILY WORKS (SUBJECT TEACHERS + VOICE + MEDIA) */}
      {activeTab === "daily-works" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addDailyWork}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              Post Subject Daily Work
            </h3>
            {myWorkOptions.length === 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl">
                Ask Super Admin to assign you to a class &amp; subject first.
              </p>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Assigned Class &amp; Subject
                  </label>
                  <select
                    value={dwOptionKey}
                    onChange={(e) => setDwOptionKey(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    {myWorkOptions.map((opt) => (
                      <option
                        key={`${opt.class_id}:${opt.subject_id}`}
                        value={`${opt.class_id}:${opt.subject_id}`}
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Work Title</label>
                  <input
                    type="text"
                    required
                    value={dwForm.title}
                    onChange={(e) => setDwForm({ ...dwForm, title: e.target.value })}
                    placeholder="e.g. Surah An-Naba Ayah 1-10 Memorization"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Date</label>
                    <input
                      type="date"
                      value={dwForm.work_date}
                      onChange={(e) => setDwForm({ ...dwForm, work_date: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Due Date (opt)
                    </label>
                    <input
                      type="date"
                      value={dwForm.due_date}
                      onChange={(e) => setDwForm({ ...dwForm, due_date: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Instructions</label>
                  <textarea
                    rows={3}
                    value={dwForm.description}
                    onChange={(e) => setDwForm({ ...dwForm, description: e.target.value })}
                    placeholder="Write homework instructions or notes..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <VoiceRecorder
                  currentUrl={dwForm.voice_url}
                  onUploaded={(url) => setDwForm((f) => ({ ...f, voice_url: url }))}
                  onClear={() => setDwForm((f) => ({ ...f, voice_url: "" }))}
                />

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-600">
                    Media &amp; Files (Images, PDFs, Videos)
                  </label>
                  <CloudinaryUpload
                    folder="swafwathul-quran/daily-works"
                    label="Add Media / PDF / Video"
                    onUploaded={(res) =>
                      setDwForm((f) => ({
                        ...f,
                        attachments: [
                          ...f.attachments,
                          {
                            url: res.url,
                            public_id: res.public_id,
                            name: res.name,
                            type:
                              res.resource_type === "image"
                                ? "image"
                                : res.resource_type === "video"
                                  ? "video"
                                  : "file",
                          },
                        ],
                      }))
                    }
                  />
                  {dwForm.attachments.length > 0 && (
                    <div className="space-y-1">
                      {dwForm.attachments.map((att, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                        >
                          <span className="truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDwForm((f) => ({
                                ...f,
                                attachments: f.attachments.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-600"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <Plus className="h-4 w-4" /> Publish Daily Work
                </button>
              </>
            )}
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">Recent Daily Works</h3>
            {dailyWorks.map((w) => (
              <div
                key={w.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      {w.classes?.name}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                      {w.subjects?.name}
                    </span>
                    <span className="text-slate-500">{w.work_date}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from("daily_works").delete().eq("id", w.id);
                      setDailyWorks((prev) => prev.filter((x) => x.id !== w.id));
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="font-bold text-slate-900">{w.title}</div>
                {w.description && <p className="text-xs text-slate-600">{w.description}</p>}
                {w.voice_url && <audio controls src={w.voice_url} className="h-9 w-full max-w-sm" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. STUDENTS (CLASS TEACHER SCOPED) */}
      {activeTab === "students" && (
        <div className="space-y-6">
          {myClassTeacherClasses.length > 0 && (
            <BulkImportPanel
              mode="students"
              classes={myClassTeacherClasses}
              onImported={({ students: added }) => {
                if (added && added.length > 0) setStudents((prev) => [...prev, ...added]);
              }}
            />
          )}
          <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
              {editingStudent ? `Edit ${editingStudent.profiles?.full_name}` : "Add Student"}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {isSuper
                ? "Super Admin can add & edit students in any class."
                : myClassTeacherClasses.length > 0
                  ? `You are Class Teacher for: ${myClassTeacherClasses.map((c) => c.name).join(", ")}`
                  : "Only Class Teachers (for their assigned class) or Super Admin can add/edit students."}
            </p>

            {myClassTeacherClasses.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
                You are not assigned as a Class Teacher for any class yet.
              </div>
            ) : (
              <form onSubmit={handleStudentSubmit} autoComplete="off" className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={stuForm.full_name}
                      onChange={(e) => setStuForm({ ...stuForm, full_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Admission No *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingStudent)}
                      value={stuForm.admission_no}
                      onChange={(e) => setStuForm({ ...stuForm, admission_no: e.target.value })}
                      placeholder="STD-101"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Class *</label>
                    <select
                      required
                      value={stuForm.class_id}
                      onChange={(e) => setStuForm({ ...stuForm, class_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      {myClassTeacherClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Roll No</label>
                    <input
                      type="text"
                      value={stuForm.roll_no}
                      onChange={(e) => setStuForm({ ...stuForm, roll_no: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Guardian Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={stuForm.guardian_name}
                      onChange={(e) => setStuForm({ ...stuForm, guardian_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Guardian Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={stuForm.guardian_phone}
                      onChange={(e) => setStuForm({ ...stuForm, guardian_phone: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Login Username *
                    </label>
                    <input
                      type="text"
                      required={!editingStudent}
                      name="class_student_username"
                      autoComplete="off"
                      data-lpignore="true"
                      value={stuForm.username}
                      onChange={(e) => setStuForm({ ...stuForm, username: e.target.value })}
                      placeholder="amina.101"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  {!editingStudent && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">
                          Portal Password *
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          name="class_student_secret"
                          autoComplete="new-password"
                          data-lpignore="true"
                          value={stuForm.password}
                          onChange={(e) => setStuForm({ ...stuForm, password: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-600">
                          Email (optional)
                        </label>
                        <input
                          type="email"
                          name="class_student_email"
                          autoComplete="off"
                          data-lpignore="true"
                          value={stuForm.email}
                          onChange={(e) => setStuForm({ ...stuForm, email: e.target.value })}
                          placeholder="Auto-generated if blank"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Gender</label>
                    <select
                      value={stuForm.gender}
                      onChange={(e) =>
                        setStuForm({ ...stuForm, gender: e.target.value as "Boy" | "Girl" })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="Boy">Boy</option>
                      <option value="Girl">Girl</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Hifz Level
                    </label>
                    <input
                      type="text"
                      value={stuForm.hifz_level}
                      onChange={(e) => setStuForm({ ...stuForm, hifz_level: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <CloudinaryUpload
                  folder="swafwathul-quran/students"
                  resourceType="image"
                  accept="image/*"
                  label="Upload Photo"
                  currentUrl={stuForm.photo_url}
                  onUploaded={(res) => setStuForm((f) => ({ ...f, photo_url: res.url }))}
                  onClear={() => setStuForm((f) => ({ ...f, photo_url: "" }))}
                  compact
                />

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingStudent}
                    className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {savingStudent
                      ? "Saving..."
                      : editingStudent
                        ? "Update Student"
                        : "Create Student"}
                  </button>
                  {editingStudent && (
                    <button
                      type="button"
                      onClick={() => setEditingStudent(null)}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Students Directory ({students.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  const list = students.filter((s) => {
                    if (studentClassFilter !== "all" && s.class_id !== studentClassFilter) return false;
                    const q = studentSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (s.profiles?.full_name || "").toLowerCase().includes(q) ||
                      s.admission_no.toLowerCase().includes(q) ||
                      s.guardian_phone.toLowerCase().includes(q)
                    );
                  });
                  const data = list.map((s, idx) => ({
                    No: idx + 1,
                    "Student Name": s.profiles?.full_name || "",
                    "Admission No": s.admission_no,
                    Class: s.classes?.name || "",
                    Gender: s.gender || "",
                    "Guardian Name": s.guardian_name,
                    "Guardian Phone": s.guardian_phone,
                    DOB: s.date_of_birth || "",
                  }));
                  const ws = XLSX.utils.json_to_sheet(data);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, "Students");
                  XLSX.writeFile(wb, "Students-Directory.xlsx");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" /> Export Excel
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student, admission no, phone..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setStudentClassFilter("all")}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    studentClassFilter === "all"
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  All ({students.length})
                </button>
                {classes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStudentClassFilter(c.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      studentClassFilter === c.id
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {c.name} ({students.filter((s) => s.class_id === c.id).length})
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {students
                .filter((s) => {
                  if (studentClassFilter !== "all" && s.class_id !== studentClassFilter) return false;
                  const q = studentSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (s.profiles?.full_name || "").toLowerCase().includes(q) ||
                    s.admission_no.toLowerCase().includes(q) ||
                    (s.profiles?.login_id || "").toLowerCase().includes(q) ||
                    s.guardian_phone.toLowerCase().includes(q)
                  );
                })
                .map((st) => {
                const canEditThis =
                  isSuper ||
                  myClassTeacherClasses.some((c) => c.id === st.class_id);
                return (
                  <div key={st.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div
                      onClick={() => setViewingStudent(st)}
                      className="flex cursor-pointer items-center gap-3 min-w-0 flex-1"
                    >
                      {st.photo_url ? (
                        <img
                          src={st.photo_url}
                          alt={st.profiles?.full_name || ""}
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                          {st.profiles?.full_name?.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-bold text-sm text-emerald-950">
                          {st.profiles?.full_name}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          User: <strong>{st.profiles?.login_id || st.admission_no}</strong> •{" "}
                          {st.admission_no} • {st.classes?.name || "Unassigned"} •{" "}
                          {st.guardian_phone}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingStudent(st)}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                      {canEditThis && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudent(st);
                            setStuForm({
                              full_name: st.profiles?.full_name || "",
                              admission_no: st.admission_no,
                              username: st.profiles?.login_id || st.admission_no,
                              roll_no: st.roll_no || "",
                              class_id: st.class_id || myClassTeacherClasses[0]?.id || "",
                              email: st.profiles?.email || "",
                              password: "",
                              guardian_name: st.guardian_name,
                              guardian_phone: st.guardian_phone,
                              secondary_phone: st.secondary_phone || "",
                              gender: st.gender || "Boy",
                              date_of_birth: st.date_of_birth || "",
                              blood_group: st.blood_group || "",
                              address: st.address || "",
                              hifz_level: st.hifz_level || "Amma Juz",
                              photo_url: st.photo_url || "",
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* 4. EXAMS, TIME TABLE & RESULTS */}
      {activeTab === "exams" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={createExam}
              className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-slate-900">Create Exam</h3>
              <input
                type="text"
                required
                value={examForm.title}
                onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                placeholder="e.g. First Term Exam 2026"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <select
                value={examForm.class_id}
                onChange={(e) => setExamForm({ ...examForm, class_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={examForm.start_date}
                  onChange={(e) => setExamForm({ ...examForm, start_date: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={examForm.end_date}
                  onChange={(e) => setExamForm({ ...examForm, end_date: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Create Exam
              </button>
            </form>

            <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Manage Exams &amp; Publish Controls
              </h3>
              {exams.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-slate-900">{ex.title}</div>
                    <div className="text-xs text-slate-500">
                      {ex.classes?.name || "All Classes"} • {ex.start_date}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleExamFlag(ex, "is_timetable_published")}
                      className={`rounded-xl px-3 py-1.5 font-bold ${
                        ex.is_timetable_published
                          ? "bg-emerald-700 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      Timetable: {ex.is_timetable_published ? "Visible" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExamFlag(ex, "hall_ticket_enabled")}
                      className={`rounded-xl px-3 py-1.5 font-bold ${
                        ex.hall_ticket_enabled
                          ? "bg-amber-400 text-emerald-950"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      Hall Ticket: {ex.hall_ticket_enabled ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExamFlag(ex, "is_results_published")}
                      className={`rounded-xl px-3 py-1.5 font-bold ${
                        ex.is_results_published
                          ? "bg-sky-700 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      Results: {ex.is_results_published ? "Published" : "Draft"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Time Table */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">Add Exam Time Table</h3>
            <form onSubmit={addTimetableRow} className="grid gap-3 sm:grid-cols-4">
              <select
                value={ttForm.exam_id}
                onChange={(e) => setTtForm({ ...ttForm, exam_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
              <select
                value={ttForm.class_id}
                onChange={(e) => {
                  const nextCls = e.target.value;
                  const firstSub = subjects.find((s) => s.class_id === nextCls || !s.class_id);
                  setTtForm({ ...ttForm, class_id: nextCls, subject_id: firstSub?.id || "" });
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={ttForm.subject_id}
                onChange={(e) => setTtForm({ ...ttForm, subject_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {subjects
                  .filter((s) => !ttForm.class_id || s.class_id === ttForm.class_id || !s.class_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <input
                type="date"
                value={ttForm.exam_date}
                onChange={(e) => setTtForm({ ...ttForm, exam_date: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={ttForm.start_time}
                onChange={(e) => setTtForm({ ...ttForm, start_time: e.target.value })}
                placeholder="Start Time"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={ttForm.end_time}
                onChange={(e) => setTtForm({ ...ttForm, end_time: e.target.value })}
                placeholder="End Time"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={ttForm.room}
                onChange={(e) => setTtForm({ ...ttForm, room: e.target.value })}
                placeholder="Room"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Save Time Table Row
              </button>
            </form>

            {timetables.length > 0 && (
              <div className="divide-y divide-slate-100 text-xs pt-2">
                {timetables.map((tt) => (
                  <div key={tt.id} className="flex items-center justify-between py-2">
                    <span>
                      <strong>{tt.classes?.name}</strong> • {tt.subjects?.name} — {tt.exam_date} (
                      {tt.start_time} - {tt.end_time})
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("exam_timetables").delete().eq("id", tt.id);
                        setTimetables((prev) => prev.filter((x) => x.id !== tt.id));
                      }}
                      className="text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Enter Exam Results */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Enter Exam Marks &amp; Results
              </h3>
              <button
                type="button"
                onClick={saveClassMarks}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Save className="h-4 w-4" /> Save Marks
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={resExamId}
                onChange={(e) => setResExamId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
              <select
                value={resClassId}
                onChange={(e) => {
                  const nextCls = e.target.value;
                  setResClassId(nextCls);
                  const firstSub = subjects.find((s) => s.class_id === nextCls || !s.class_id);
                  if (firstSub) setResSubjectId(firstSub.id);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={resSubjectId}
                onChange={(e) => setResSubjectId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {subjects
                  .filter((s) => !resClassId || s.class_id === resClassId || !s.class_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100">
              {students
                .filter((s) => s.class_id === resClassId)
                .map((st) => {
                  const row = marksDraft[st.id] || {
                    marks: "",
                    max: "100",
                    absent: false,
                    remarks: "",
                  };
                  return (
                    <div key={st.id} className="grid gap-2 py-3 sm:grid-cols-12 items-center">
                      <div className="sm:col-span-4">
                        <div className="font-bold text-sm text-slate-900">
                          {st.profiles?.full_name}
                        </div>
                        <div className="text-xs text-slate-500">{st.admission_no}</div>
                      </div>
                      <input
                        type="number"
                        disabled={row.absent}
                        placeholder="Marks"
                        value={row.marks}
                        onChange={(e) =>
                          setMarksDraft((d) => ({
                            ...d,
                            [st.id]: { ...row, marks: e.target.value },
                          }))
                        }
                        className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={row.max}
                        onChange={(e) =>
                          setMarksDraft((d) => ({
                            ...d,
                            [st.id]: { ...row, max: e.target.value },
                          }))
                        }
                        className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
                      />
                      <label className="sm:col-span-1 flex items-center gap-1 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={row.absent}
                          onChange={(e) =>
                            setMarksDraft((d) => ({
                              ...d,
                              [st.id]: { ...row, absent: e.target.checked },
                            }))
                          }
                        />
                        AB
                      </label>
                      <input
                        type="text"
                        placeholder="Teacher remarks"
                        value={row.remarks}
                        onChange={(e) =>
                          setMarksDraft((d) => ({
                            ...d,
                            [st.id]: { ...row, remarks: e.target.value },
                          }))
                        }
                        className="sm:col-span-3 rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
                      />
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* 5. WORKS & ACHIEVEMENTS */}
      {activeTab === "activities" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addActivity}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              Add Work / Achievement / Focus Note
            </h3>
            <select
              value={actForm.student_id}
              onChange={(e) => setActForm({ ...actForm, student_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.profiles?.full_name} ({s.admission_no})
                </option>
              ))}
            </select>
            <select
              value={actForm.category}
              onChange={(e) =>
                setActForm({ ...actForm, category: e.target.value as ActivityRow["category"] })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {[
                "Academic",
                "Quran & Hifz",
                "Achievement",
                "Co-Curricular",
                "Character & Akhlaq",
                "Out of Focus",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={actForm.title}
              onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
              placeholder="Title (e.g. 1st Place in Qira'at / Needs Tajweed Focus)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="date"
              value={actForm.activity_date}
              onChange={(e) => setActForm({ ...actForm, activity_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={actForm.description}
              onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
              placeholder="Detailed observation or achievement notes..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <CloudinaryUpload
              folder="swafwathul-quran/activities"
              label="Attach Certificate / Photo"
              currentUrl={actForm.media_url}
              onUploaded={(res) =>
                setActForm((f) => ({
                  ...f,
                  media_url: res.url,
                  media_type: res.resource_type === "image" ? "image" : "file",
                }))
              }
              onClear={() => setActForm((f) => ({ ...f, media_url: "", media_type: "" }))}
              compact
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Add Activity Record
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {activities.map((a) => (
              <div
                key={a.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                      {a.category}
                    </span>
                    <span className="font-bold text-slate-700">{a.students?.profiles?.full_name}</span>
                    <span className="text-slate-400">{a.activity_date}</span>
                  </div>
                  <div className="mt-1.5 font-bold text-slate-900">{a.title}</div>
                  {a.description && <p className="text-xs text-slate-600 mt-1">{a.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from("activities").delete().eq("id", a.id);
                    setActivities((prev) => prev.filter((x) => x.id !== a.id));
                  }}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. STAR BOARD & LEADERBOARD */}
      {activeTab === "stars" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={awardStars}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Award Stars</h3>
            <select
              value={starForm.student_id}
              onChange={(e) => setStarForm({ ...starForm, student_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.profiles?.full_name} ({s.admission_no})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              {[1, 2, 5, 10, -1].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStarForm({ ...starForm, stars: n })}
                  className={`flex-1 rounded-xl py-2 text-xs font-extrabold ${
                    starForm.stars === n
                      ? "bg-amber-400 text-emerald-950"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {n > 0 ? `+${n}` : n} ★
                </button>
              ))}
            </div>
            <select
              value={starForm.category}
              onChange={(e) => setStarForm({ ...starForm, category: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              {["Quran & Hifz", "Discipline & Adab", "Homework", "Cleanliness", "Attendance", "Helping Peers"].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <input
              type="text"
              required
              value={starForm.reason}
              onChange={(e) => setStarForm({ ...starForm, reason: e.target.value })}
              placeholder="Reason (e.g. Memorized Surah Al-Mulk cleanly)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-emerald-950 hover:bg-amber-300"
            >
              Update Star Board
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-lg font-bold text-slate-900 mb-3">
                School Leaderboard
              </h3>
              <div className="space-y-2">
                {leaderboard.slice(0, 10).map((lb, idx) => (
                  <div
                    key={lb.student_id}
                    className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-sm"
                  >
                    <span className="font-bold">
                      #{idx + 1} {lb.full_name}{" "}
                      <span className="text-xs font-normal text-slate-500">({lb.class_name})</span>
                    </span>
                    <span className="font-extrabold text-amber-600">{lb.total_stars} ★</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h4 className="font-display text-base font-bold text-slate-900 mb-3">
                Recent Star Entries
              </h4>
              <div className="space-y-2 text-xs">
                {stars.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span>
                      <strong>{s.students?.profiles?.full_name}</strong> — {s.reason} ({s.stars > 0 ? `+${s.stars}` : s.stars}★)
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("star_entries").delete().eq("id", s.id);
                        setStars((prev) => prev.filter((x) => x.id !== s.id));
                      }}
                      className="text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. HOLIDAYS */}
      {activeTab === "holidays" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addHoliday}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Mark School Holiday</h3>
            <input
              type="date"
              required
              value={holForm.holiday_date}
              onChange={(e) => setHolForm({ ...holForm, holiday_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              value={holForm.title}
              onChange={(e) => setHolForm({ ...holForm, title: e.target.value })}
              placeholder="Holiday Name (e.g. Eid-ul-Fitr)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <select
              value={holForm.holiday_type}
              onChange={(e) =>
                setHolForm({ ...holForm, holiday_type: e.target.value as HolidayRow["holiday_type"] })
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              {["Islamic", "Public", "School", "Vacation"].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={holForm.description}
              onChange={(e) => setHolForm({ ...holForm, description: e.target.value })}
              placeholder="Notes..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Mark Holiday
            </button>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">Marked Holidays</h3>
            {holidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-2xl bg-amber-50/60 border border-amber-100 p-4"
              >
                <div>
                  <div className="font-bold text-slate-900">{h.title}</div>
                  <div className="text-xs text-slate-600">
                    {h.holiday_date} • {h.holiday_type}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from("holidays").delete().eq("id", h.id);
                    setHolidays((prev) => prev.filter((x) => x.id !== h.id));
                  }}
                  className="text-rose-600 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. SPECIAL DAYS */}
      {activeTab === "special-days" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addSpecialDay}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Add Special Day</h3>
            <input
              type="text"
              required
              value={sdForm.title}
              onChange={(e) => setSdForm({ ...sdForm, title: e.target.value })}
              placeholder="Event Title"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={sdForm.event_date}
                onChange={(e) => setSdForm({ ...sdForm, event_date: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={sdForm.category}
                onChange={(e) => setSdForm({ ...sdForm, category: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {["Islamic", "School Event", "Competition", "Parents Meet", "Celebration"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={sdForm.description}
              onChange={(e) => setSdForm({ ...sdForm, description: e.target.value })}
              placeholder="Event description..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <CloudinaryUpload
              folder="swafwathul-quran/special-days"
              resourceType="image"
              accept="image/*"
              label="Upload Event Poster"
              currentUrl={sdForm.banner_url}
              onUploaded={(res) => setSdForm((f) => ({ ...f, banner_url: res.url }))}
              onClear={() => setSdForm((f) => ({ ...f, banner_url: "" }))}
              compact
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Add Special Day
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {specialDays.map((sd) => (
              <div
                key={sd.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex items-start justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-amber-700">
                    {sd.category} • {sd.event_date}
                  </div>
                  <div className="font-bold text-slate-900 mt-1">{sd.title}</div>
                  {sd.description && <p className="text-xs text-slate-600 mt-1">{sd.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from("special_days").delete().eq("id", sd.id);
                    setSpecialDays((prev) => prev.filter((x) => x.id !== sd.id));
                  }}
                  className="text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. PARENTS TASKS */}
      {activeTab === "parent-tasks" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addParentTask}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Add Parents Task</h3>
            <input
              type="text"
              required
              value={ptForm.title}
              onChange={(e) => setPtForm({ ...ptForm, title: e.target.value })}
              placeholder="Task Title (e.g. Revise Surah Al-Fatiha daily)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <select
              value={ptForm.class_id}
              onChange={(e) => setPtForm({ ...ptForm, class_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={ptForm.due_date}
              onChange={(e) => setPtForm({ ...ptForm, due_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={ptForm.description}
              onChange={(e) => setPtForm({ ...ptForm, description: e.target.value })}
              placeholder="Guidance for parents..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <CloudinaryUpload
              folder="swafwathul-quran/parent-tasks"
              label="Attach Guide / File"
              currentUrl={ptForm.attachment_url}
              onUploaded={(res) => setPtForm((f) => ({ ...f, attachment_url: res.url }))}
              onClear={() => setPtForm((f) => ({ ...f, attachment_url: "" }))}
              compact
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Publish Parent Task
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {parentTasks.map((pt) => {
              const count = taskCompletions.filter((c) => c.task_id === pt.id && c.completed).length;
              return (
                <div
                  key={pt.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-emerald-700">
                      {pt.classes?.name || "All School"} • {count} parent(s) completed
                    </div>
                    <div className="font-bold text-slate-900 mt-1">{pt.title}</div>
                    {pt.description && <p className="text-xs text-slate-600 mt-1">{pt.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from("parent_tasks").delete().eq("id", pt.id);
                      setParentTasks((prev) => prev.filter((x) => x.id !== pt.id));
                    }}
                    className="text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 10. DAILY ROUTINE */}
      {activeTab === "routine" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={addRoutine}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">Add Routine Slot</h3>
            <input
              type="text"
              required
              value={rtForm.time_slot}
              onChange={(e) => setRtForm({ ...rtForm, time_slot: e.target.value })}
              placeholder="08:30 AM - 09:00 AM"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              value={rtForm.title}
              onChange={(e) => setRtForm({ ...rtForm, title: e.target.value })}
              placeholder="Activity Title"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={rtForm.description}
              onChange={(e) => setRtForm({ ...rtForm, description: e.target.value })}
              placeholder="Description..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              value={rtForm.sort_order}
              onChange={(e) => setRtForm({ ...rtForm, sort_order: Number(e.target.value) })}
              placeholder="Order"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Add Routine Item
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {routines.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900 mr-2">
                    {r.time_slot}
                  </span>
                  <strong className="text-sm text-slate-900">{r.title}</strong>
                  {r.description && <p className="text-xs text-slate-500 mt-1">{r.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from("daily_routines").delete().eq("id", r.id);
                    setRoutines((prev) => prev.filter((x) => x.id !== r.id));
                  }}
                  className="text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewingStudent && (
        <StudentDetailModal
          student={viewingStudent}
          classes={classes}
          canEdit={
            isSuper ||
            myClassTeacherClasses.some((c) => c.id === viewingStudent.class_id)
          }
          onClose={() => setViewingStudent(null)}
          onUpdated={(upd) => {
            setStudents((prev) => prev.map((s) => (s.id === upd.id ? upd : s)));
            setViewingStudent(upd);
          }}
        />
      )}
    </PortalShell>
  );
}