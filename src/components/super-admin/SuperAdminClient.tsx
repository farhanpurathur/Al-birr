"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  UserCog,
  School,
  BookOpen,
  Users,
  Wallet,
  KeyRound,
  Settings,
  LayoutDashboard,
  Plus,
  Trash2,
  Edit3,
  CheckSquare,
  Square,
  AlertCircle,
  CheckCircle2,
  Save,
  Search,
  Eye,
  Download,
  ArrowRightLeft,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PortalShell, type NavItem } from "@/components/PortalShell";
import { CloudinaryUpload } from "@/components/CloudinaryUpload";
import { BulkImportPanel } from "@/components/BulkImportPanel";
import { StudentDetailModal } from "@/components/StudentDetailModal";
import { TeacherDetailModal } from "@/components/TeacherDetailModal";
import { formatCurrency } from "@/lib/utils";
import type {
  ClassRow,
  FeeTermRow,
  Profile,
  SchoolSettings,
  StudentFeeRow,
  StudentRow,
  SubjectRow,
  TeacherAssignment,
  TeacherRow,
} from "@/lib/types";

interface Props {
  profile: Profile;
  initialSchool: SchoolSettings;
  initialTeachers: TeacherRow[];
  initialClasses: ClassRow[];
  initialSubjects: SubjectRow[];
  initialAssignments: TeacherAssignment[];
  initialStudents: StudentRow[];
  initialFeeTerms: FeeTermRow[];
  initialStudentFees: StudentFeeRow[];
  initialProfiles: Profile[];
}

function generateReceiptNo(): string {
  return `SQ-${Date.now().toString().slice(-6)}`;
}

export function SuperAdminClient({
  profile,
  initialSchool,
  initialTeachers,
  initialClasses,
  initialSubjects,
  initialAssignments,
  initialStudents,
  initialFeeTerms,
  initialStudentFees,
  initialProfiles,
}: Props) {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [viewingStudent, setViewingStudent] = useState<StudentRow | null>(null);
  const [viewingTeacher, setViewingTeacher] = useState<TeacherRow | null>(null);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [teacherDesignationFilter, setTeacherDesignationFilter] = useState("all");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState("all");
  const [promoteFromId, setPromoteFromId] = useState(initialClasses[0]?.id || "");
  const [promoteToId, setPromoteToId] = useState(initialClasses[1]?.id || initialClasses[0]?.id || "");

  const [school, setSchool] = useState(initialSchool);
  const [teachers, setTeachers] = useState(initialTeachers);
  const [classes, setClasses] = useState(initialClasses);
  const [subjects, setSubjects] = useState(initialSubjects);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [students, setStudents] = useState(initialStudents);
  const [feeTerms, setFeeTerms] = useState(initialFeeTerms);
  const [studentFees, setStudentFees] = useState(initialStudentFees);
  const [allProfiles, setAllProfiles] = useState(initialProfiles);

  // 1. Teachers + Subject Assignment forms
  const [editingTeacher, setEditingTeacher] = useState<TeacherRow | null>(null);
  const [tchForm, setTchForm] = useState({
    full_name: "",
    employee_code: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    qualification: "",
    specialization: "",
    bio: "",
    avatar_url: "",
  });
  const [assignForm, setAssignForm] = useState({
    teacher_id: initialTeachers[0]?.id || "",
    class_id: initialClasses[0]?.id || "",
    subject_id: initialSubjects[0]?.id || "",
  });

  // 2. Classes form
  const [editingClass, setEditingClass] = useState<ClassRow | null>(null);
  const [clsForm, setClsForm] = useState({
    name: "",
    section: "Primary",
    room_number: "",
    class_teacher_id: "",
    display_order: initialClasses.length + 1,
  });

  // 3. Subjects form
  const [editingSubject, setEditingSubject] = useState<SubjectRow | null>(null);
  const [subjectClassFilter, setSubjectClassFilter] = useState<string>("all");
  const [subForm, setSubForm] = useState({
    class_id: initialClasses[0]?.id || "",
    name: "",
    code: "",
    category: "Islamic Studies",
    description: "",
  });

  // 4. Students form
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null);
  const [stuForm, setStuForm] = useState({
    full_name: "",
    admission_no: "",
    username: "",
    roll_no: "",
    class_id: initialClasses[0]?.id || "",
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

  // 5. Cash Management forms
  const [termForm, setTermForm] = useState({
    title: "",
    default_amount: "3500",
    due_date: "",
    description: "",
  });
  const [cashAssignForm, setCashAssignForm] = useState({
    mode: "class" as "class" | "student",
    class_id: initialClasses[0]?.id || "",
    student_id: initialStudents[0]?.id || "",
    fee_term_id: initialFeeTerms[0]?.id || "",
    title: initialFeeTerms[0]?.title || "",
    amount: String(initialFeeTerms[0]?.default_amount || 1000),
    due_date: initialFeeTerms[0]?.due_date || "",
  });
  const [feeFilterClass, setFeeFilterClass] = useState("all");
  const [feeFilterStatus, setFeeFilterStatus] = useState<"all" | "paid" | "unpaid">("all");

  // 6. Password editing
  const [pwSearch, setPwSearch] = useState("");
  const [pwTargets, setPwTargets] = useState<Record<string, string>>({});

  // Cash stats
  const cashStats = useMemo(() => {
    const total = studentFees.reduce((s, f) => s + Number(f.amount), 0);
    const collected = studentFees
      .filter((f) => f.is_paid)
      .reduce((s, f) => s + Number(f.amount), 0);
    return { total, collected, pending: Math.max(0, total - collected) };
  }, [studentFees]);

  const filteredFees = useMemo(() => {
    return studentFees.filter((f) => {
      if (feeFilterStatus === "paid" && !f.is_paid) return false;
      if (feeFilterStatus === "unpaid" && f.is_paid) return false;
      if (feeFilterClass !== "all") {
        const stu = students.find((s) => s.id === f.student_id);
        if (stu?.class_id !== feeFilterClass) return false;
      }
      return true;
    });
  }, [studentFees, feeFilterStatus, feeFilterClass, students]);

  const studentStats = useMemo(() => {
    const boys = students.filter((s) => s.gender === "Boy").length;
    const girls = students.filter((s) => s.gender === "Girl").length;
    return { total: students.length, boys, girls };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentClassFilter !== "all" && s.class_id !== studentClassFilter) return false;
      if (!q) return true;
      return (
        (s.profiles?.full_name || "").toLowerCase().includes(q) ||
        s.admission_no.toLowerCase().includes(q) ||
        (s.profiles?.login_id || "").toLowerCase().includes(q) ||
        s.guardian_name.toLowerCase().includes(q) ||
        s.guardian_phone.toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, studentClassFilter]);

  function exportStudentsExcel() {
    const data = filteredStudents.map((s, idx) => ({
      No: idx + 1,
      "Student Name": s.profiles?.full_name || "",
      "Admission No": s.admission_no,
      "Login Username": s.profiles?.login_id || s.admission_no,
      Class: s.classes?.name || "",
      Division: s.division || "A",
      "Roll No": s.roll_no || "",
      Gender: s.gender || "",
      "Guardian Name": s.guardian_name,
      "Guardian Phone": s.guardian_phone,
      DOB: s.date_of_birth || "",
      "Hifz Level": s.hifz_level || "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "Swafwathul-Quran-Students.xlsx");
  }

  const teacherAssignedClassesMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const t of teachers) {
      const items: string[] = [];
      for (const c of classes) {
        if (c.class_teacher_id === t.id) {
          items.push(`${c.name} (Class Teacher)`);
        }
      }
      for (const a of assignments) {
        if (a.teacher_id === t.id) {
          const clsName = a.classes?.name || classes.find((c) => c.id === a.class_id)?.name || "Class";
          const subName = a.subjects?.name || subjects.find((s) => s.id === a.subject_id)?.name || "Subject";
          const label = `${clsName} (${subName})`;
          if (!items.includes(label)) items.push(label);
        }
      }
      map[t.id] = items;
    }
    return map;
  }, [teachers, classes, assignments, subjects]);

  const teacherDesignations = useMemo(() => {
    const set = new Set<string>();
    teachers.forEach((t) => set.add(t.designation || "Teacher"));
    return Array.from(set).sort();
  }, [teachers]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teachers.filter((t) => {
      const desig = t.designation || "Teacher";
      if (teacherDesignationFilter !== "all" && desig !== teacherDesignationFilter) return false;
      if (!q) return true;
      return (
        (t.profiles?.full_name || "").toLowerCase().includes(q) ||
        t.employee_code.toLowerCase().includes(q) ||
        (t.profiles?.login_id || "").toLowerCase().includes(q) ||
        (t.profiles?.phone || "").toLowerCase().includes(q) ||
        (t.service_book_no || "").toLowerCase().includes(q) ||
        (t.specialization || "").toLowerCase().includes(q)
      );
    });
  }, [teachers, teacherSearch, teacherDesignationFilter]);

  function exportTeachersExcel() {
    const data = filteredTeachers.map((t, idx) => ({
      No: idx + 1,
      "Full Name": t.profiles?.full_name || "",
      "Staff ID": t.employee_code,
      "Login Username": t.profiles?.login_id || t.employee_code,
      Designation: t.designation || "Teacher",
      "Service Type": t.service_type || "Permanent",
      "Service Book No": t.service_book_no || "",
      Phone: t.profiles?.phone || "",
      Qualification: t.qualification || "",
      Specialization: t.specialization || "",
      District: t.district || "",
      "Assigned Classes": (teacherAssignedClassesMap[t.id] || []).join(", "),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Teachers");
    XLSX.writeFile(wb, "Swafwathul-Quran-Teachers.xlsx");
  }

  async function promoteClassStudents() {
    if (!promoteFromId || !promoteToId || promoteFromId === promoteToId) {
      return setNotice({ type: "err", text: "Choose two different classes to promote/transfer." });
    }
    const { data, error } = await supabase
      .from("students")
      .update({ class_id: promoteToId })
      .eq("class_id", promoteFromId)
      .select("*, profiles(*), classes(*)");
    if (error) return setNotice({ type: "err", text: error.message });
    const updatedMap = new Map((data || []).map((r) => [r.id, r as unknown as StudentRow]));
    setStudents((prev) => prev.map((s) => updatedMap.get(s.id) || s));
    setNotice({ type: "ok", text: `Moved ${updatedMap.size} student(s) to target class.` });
  }

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "students", label: "All Students", icon: Users, badge: students.length },
    { id: "teachers", label: "Teachers & Assign", icon: UserCog, badge: teachers.length },
    { id: "classes", label: "Classes", icon: School, badge: classes.length },
    { id: "subjects", label: "Subjects", icon: BookOpen, badge: subjects.length },
    { id: "fees", label: "Cash Management", icon: Wallet },
    { id: "passwords", label: "Edit Passwords", icon: KeyRound },
    { id: "settings", label: "School Settings", icon: Settings },
  ];

  // Handlers
  async function saveTeacher(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (editingTeacher) {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_teacher",
          teacher_id: editingTeacher.id,
          profile_id: editingTeacher.profile_id,
          full_name: tchForm.full_name.trim(),
          username: tchForm.username.trim(),
          phone: tchForm.phone || null,
          qualification: tchForm.qualification || null,
          specialization: tchForm.specialization || null,
          bio: tchForm.bio || null,
          avatar_url: tchForm.avatar_url || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) return setNotice({ type: "err", text: json.error || "Failed to update teacher" });

      setTeachers((prev) =>
        prev.map((t) => (t.id === editingTeacher.id ? (json.teacher as TeacherRow) : t))
      );
      setEditingTeacher(null);
      setNotice({ type: "ok", text: "Teacher updated." });
    } else {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_teacher", ...tchForm }),
      });
      const json = await res.json();
      if (!res.ok) return setNotice({ type: "err", text: json.error || "Failed to add teacher" });

      const { data: fresh } = await supabase
        .from("teachers")
        .select("*, profiles(*)")
        .eq("id", json.teacher.id)
        .single();
      if (fresh) {
        const row = fresh as unknown as TeacherRow;
        setTeachers((prev) => [...prev, row]);
        if (row.profiles) setAllProfiles((prev) => [...prev, row.profiles!]);
      }
      setNotice({
        type: "ok",
        text: `Teacher ${tchForm.username || tchForm.employee_code.toUpperCase()} created!`,
      });
    }
    setTchForm({
      full_name: "",
      employee_code: "",
      username: "",
      email: "",
      phone: "",
      password: "",
      qualification: "",
      specialization: "",
      bio: "",
      avatar_url: "",
    });
  }

  async function assignSubjectTeacher(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const { data, error } = await supabase
      .from("teacher_subject_assignments")
      .upsert(assignForm, { onConflict: "teacher_id,class_id,subject_id" })
      .select("*, teachers(*, profiles(full_name)), classes(*), subjects(*)")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setAssignments((prev) => [
      ...prev.filter((a) => a.id !== data.id),
      data as unknown as TeacherAssignment,
    ]);
    setNotice({ type: "ok", text: "Teacher assigned to subject & class." });
  }

  async function saveClass(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const payload = {
      name: clsForm.name.trim(),
      section: clsForm.section,
      room_number: clsForm.room_number || null,
      class_teacher_id: clsForm.class_teacher_id || null,
      display_order: Number(clsForm.display_order || 0),
    };
    const q = editingClass
      ? supabase.from("classes").update(payload).eq("id", editingClass.id)
      : supabase.from("classes").insert(payload);
    const { data, error } = await q.select("*, teachers(*, profiles(full_name))").single();
    if (error) return setNotice({ type: "err", text: error.message });
    const row = data as unknown as ClassRow;
    setClasses((prev) =>
      editingClass ? prev.map((c) => (c.id === row.id ? row : c)) : [...prev, row]
    );
    setEditingClass(null);
    setClsForm({
      name: "",
      section: "Primary",
      room_number: "",
      class_teacher_id: "",
      display_order: classes.length + 2,
    });
    setNotice({ type: "ok", text: "Class saved." });
  }

  async function saveSubject(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const payload = {
      class_id: subForm.class_id || null,
      name: subForm.name.trim(),
      code: subForm.code.trim().toUpperCase(),
      category: subForm.category,
      description: subForm.description || null,
    };
    const q = editingSubject
      ? supabase.from("subjects").update(payload).eq("id", editingSubject.id)
      : supabase.from("subjects").insert(payload);
    const { data, error } = await q.select("*, classes(id, name)").single();
    if (error) return setNotice({ type: "err", text: error.message });
    const row = data as unknown as SubjectRow;
    setSubjects((prev) =>
      editingSubject ? prev.map((s) => (s.id === row.id ? row : s)) : [...prev, row]
    );
    setEditingSubject(null);
    setSubForm({
      class_id: subForm.class_id || classes[0]?.id || "",
      name: "",
      code: "",
      category: "Islamic Studies",
      description: "",
    });
    setNotice({ type: "ok", text: "Subject saved." });
  }

  async function saveStudent(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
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
      if (!res.ok) return setNotice({ type: "err", text: json.error || "Failed to update student" });

      setStudents((prev) =>
        prev.map((s) => (s.id === editingStudent.id ? (json.student as StudentRow) : s))
      );
      setEditingStudent(null);
      setNotice({ type: "ok", text: "Student updated." });
    } else {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_student", ...stuForm }),
      });
      const json = await res.json();
      if (!res.ok) return setNotice({ type: "err", text: json.error || "Failed to add student" });
      const { data: fresh } = await supabase
        .from("students")
        .select("*, profiles(*), classes(*)")
        .eq("id", json.student.id)
        .single();
      if (fresh) {
        const row = fresh as unknown as StudentRow;
        setStudents((prev) => [...prev, row]);
        if (row.profiles) setAllProfiles((prev) => [...prev, row.profiles!]);
      }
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
      class_id: classes[0]?.id || "",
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
  }

  async function addFeeTerm(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from("fee_terms")
      .insert({
        title: termForm.title.trim(),
        academic_year: school.academic_year || "2026-2027",
        default_amount: Number(termForm.default_amount || 0),
        due_date: termForm.due_date || null,
        description: termForm.description || null,
      })
      .select("*")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setFeeTerms((prev) => [data as FeeTermRow, ...prev]);
    setTermForm({ title: "", default_amount: "3500", due_date: "", description: "" });
    setNotice({ type: "ok", text: "Fee term added." });
  }

  async function assignCashToStudents(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const targets =
      cashAssignForm.mode === "class"
        ? students.filter((s) => s.class_id === cashAssignForm.class_id)
        : students.filter((s) => s.id === cashAssignForm.student_id);

    if (targets.length === 0) return setNotice({ type: "err", text: "No students selected." });

    const rows = targets.map((st) => ({
      student_id: st.id,
      fee_term_id: cashAssignForm.fee_term_id || null,
      title: cashAssignForm.title.trim(),
      amount: Number(cashAssignForm.amount || 0),
      due_date: cashAssignForm.due_date || null,
      is_paid: false,
      updated_by: profile.id,
    }));

    const { data, error } = await supabase
      .from("student_fees")
      .insert(rows)
      .select("*, students(*, profiles(full_name), classes(name))");
    if (error) return setNotice({ type: "err", text: error.message });
    setStudentFees((prev) => [...(data as unknown as StudentFeeRow[]), ...prev]);
    setNotice({ type: "ok", text: `Fee assigned to ${rows.length} student(s).` });
  }

  async function toggleFeePaid(fee: StudentFeeRow) {
    const nextPaid = !fee.is_paid;
    const generatedReceipt = fee.receipt_no || generateReceiptNo();
    const { data, error } = await supabase
      .from("student_fees")
      .update({
        is_paid: nextPaid,
        paid_at: nextPaid ? new Date().toISOString() : null,
        receipt_no: nextPaid ? generatedReceipt : fee.receipt_no,
        updated_by: profile.id,
      })
      .eq("id", fee.id)
      .select("*, students(*, profiles(full_name), classes(name))")
      .single();
    if (error) return setNotice({ type: "err", text: error.message });
    setStudentFees((prev) =>
      prev.map((f) => (f.id === fee.id ? (data as unknown as StudentFeeRow) : f))
    );
  }

  async function changeUserPassword(targetProfileId: string) {
    const pw = pwTargets[targetProfileId] || "";
    if (pw.length < 6) {
      return setNotice({ type: "err", text: "Password must be at least 6 characters." });
    }
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_password",
        target_profile_id: targetProfileId,
        new_password: pw,
      }),
    });
    const json = await res.json();
    if (!res.ok) return setNotice({ type: "err", text: json.error || "Failed to update password" });
    setPwTargets((prev) => ({ ...prev, [targetProfileId]: "" }));
    setNotice({ type: "ok", text: "Password updated successfully!" });
  }

  async function saveSchoolSettings(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase
      .from("school_settings")
      .update({
        school_name: school.school_name,
        subtitle: school.subtitle,
        tagline: school.tagline,
        academic_year: school.academic_year,
        address: school.address,
        phone: school.phone,
        email: school.email,
        logo_url: school.logo_url,
        principal_name: school.principal_name,
        hall_ticket_note: school.hall_ticket_note,
      })
      .eq("id", 1);
    if (error) return setNotice({ type: "err", text: error.message });
    setNotice({ type: "ok", text: "School settings saved." });
  }

  return (
    <PortalShell
      profile={profile}
      portalTitle="Super Admin Console"
      portalBadge="Full System Control"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(t) => {
        setNotice(null);
        setActiveTab(t);
      }}
    >
      {/* Super Admin Quick Bar -> Admin Panel Access */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-900 to-emerald-950 p-4 text-white shadow-sm">
        <div className="text-xs sm:text-sm">
          <strong className="text-amber-300">Super Admin Mode:</strong> You have full control over
          teachers, subjects, classes, students, cash/fees, passwords, and all Admin tools.
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 transition"
        >
          <LayoutDashboard className="h-4 w-4" />
          Open Admin Panel (Attendance, Exams, Daily Works, Stars)
        </Link>
      </div>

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

      {/* 0. OVERVIEW DASHBOARD */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* School Identity Card */}
          <div className="rounded-3xl border border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-bold text-emerald-900">
                  Academic Year {school.academic_year}
                </span>
                <h3 className="font-display text-lg sm:text-2xl font-extrabold text-emerald-950">
                  {school.school_name} — {school.subtitle}
                </h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                    {school.address}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-emerald-700" />
                    {school.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-emerald-700" />
                    {school.email}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className="w-fit rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Edit School Info
              </button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveTab("students")}
              className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 text-left shadow-sm hover:border-emerald-300 transition"
            >
              <div className="text-xs font-bold text-slate-500">Enrolled Students</div>
              <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-950">
                {studentStats.total}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                Boys: {studentStats.boys} • Girls: {studentStats.girls}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("classes")}
              className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 text-left shadow-sm hover:border-emerald-300 transition"
            >
              <div className="text-xs font-bold text-slate-500">Classes &amp; Divisions</div>
              <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
                {classes.length}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-slate-500 truncate">
                {classes.map((c) => `${c.name} (${students.filter((s) => s.class_id === c.id).length})`).join(" • ")}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("teachers")}
              className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 text-left shadow-sm hover:border-emerald-300 transition"
            >
              <div className="text-xs font-bold text-slate-500">Teachers</div>
              <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-amber-600">
                {teachers.length}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-slate-500">
                Subjects: {subjects.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("fees")}
              className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 text-left shadow-sm hover:border-emerald-300 transition"
            >
              <div className="text-xs font-bold text-slate-500">Cash Collected</div>
              <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-700">
                {formatCurrency(cashStats.collected)}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-rose-600">
                Pending: {formatCurrency(cashStats.pending)}
              </div>
            </button>
          </div>

          {/* Class Breakdown + Quick Actions */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h4 className="font-display text-base font-bold text-slate-900">
                Class Strength
              </h4>
              <div className="space-y-2.5">
                {classes.map((c) => {
                  const count = students.filter((s) => s.class_id === c.id).length;
                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setStudentClassFilter(c.id);
                        setActiveTab("students");
                      }}
                      className="cursor-pointer flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5 hover:bg-emerald-50/50 transition"
                    >
                      <div>
                        <div className="font-bold text-sm text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500">
                          Class Teacher: {c.teachers?.profiles?.full_name || "Unassigned"}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-900">
                        {count} Students
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h4 className="font-display text-base font-bold text-slate-900">Quick Actions</h4>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab("students")}
                  className="rounded-2xl bg-emerald-50 p-3.5 text-left text-emerald-900 hover:bg-emerald-100"
                >
                  + Add / Import Students
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("teachers")}
                  className="rounded-2xl bg-amber-50 p-3.5 text-left text-amber-950 hover:bg-amber-100"
                >
                  + Add Teachers &amp; Assign
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("fees")}
                  className="rounded-2xl bg-sky-50 p-3.5 text-left text-sky-900 hover:bg-sky-100"
                >
                  Cash &amp; Fee Checkoff
                </button>
                <Link
                  href="/admin"
                  className="rounded-2xl bg-slate-100 p-3.5 text-left text-slate-900 hover:bg-slate-200"
                >
                  Attendance, Exams &amp; Works →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. TEACHERS & SUBJECT ASSIGNMENTS */}
      {activeTab === "teachers" && (
        <div className="space-y-6">
          <BulkImportPanel
            mode="teachers"
            onImported={({ teachers: added }) => {
              if (!added || added.length === 0) return;
              setTeachers((prev) => [...prev, ...added]);
              const newProfs = added.map((t) => t.profiles).filter((p): p is Profile => Boolean(p));
              if (newProfs.length > 0) setAllProfiles((prev) => [...prev, ...newProfs]);
            }}
          />
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={saveTeacher}
              autoComplete="off"
              className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
            >
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingTeacher ? `Edit ${editingTeacher.profiles?.full_name}` : "Add Teacher"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={tchForm.full_name}
                  onChange={(e) => setTchForm({ ...tchForm, full_name: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  disabled={Boolean(editingTeacher)}
                  placeholder="Staff ID (e.g. TCH-01) *"
                  value={tchForm.employee_code}
                  onChange={(e) => setTchForm({ ...tchForm, employee_code: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                />
                <input
                  type="text"
                  required={!editingTeacher}
                  name="teacher_custom_username"
                  autoComplete="off"
                  data-lpignore="true"
                  placeholder="Login Username * (e.g. usthad.ali)"
                  value={tchForm.username}
                  onChange={(e) => setTchForm({ ...tchForm, username: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                {!editingTeacher && (
                  <input
                    type="password"
                    required
                    minLength={6}
                    name="teacher_custom_secret"
                    autoComplete="new-password"
                    data-lpignore="true"
                    placeholder="Password * (6+ chars)"
                    value={tchForm.password}
                    onChange={(e) => setTchForm({ ...tchForm, password: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                )}
                {!editingTeacher && (
                  <input
                    type="email"
                    name="teacher_contact_email"
                    autoComplete="off"
                    data-lpignore="true"
                    placeholder="Email (optional)"
                    value={tchForm.email}
                    onChange={(e) => setTchForm({ ...tchForm, email: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                )}
                <input
                  type="tel"
                  placeholder="Phone"
                  value={tchForm.phone}
                  onChange={(e) => setTchForm({ ...tchForm, phone: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Qualification"
                  value={tchForm.qualification}
                  onChange={(e) => setTchForm({ ...tchForm, qualification: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Specialization (e.g. Hifz & Tajweed)"
                value={tchForm.specialization}
                onChange={(e) => setTchForm({ ...tchForm, specialization: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <CloudinaryUpload
                folder="swafwathul-quran/teachers"
                resourceType="image"
                accept="image/*"
                label="Teacher Photo"
                currentUrl={tchForm.avatar_url}
                onUploaded={(res) => setTchForm((f) => ({ ...f, avatar_url: res.url }))}
                onClear={() => setTchForm((f) => ({ ...f, avatar_url: "" }))}
                compact
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  {editingTeacher ? "Update Teacher" : "Create Teacher"}
                </button>
                {editingTeacher && (
                  <button
                    type="button"
                    onClick={() => setEditingTeacher(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Teachers ({filteredTeachers.length}
                  {filteredTeachers.length !== teachers.length ? ` of ${teachers.length}` : ""})
                </h3>
                <button
                  type="button"
                  onClick={exportTeachersExcel}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Download className="h-3.5 w-3.5" /> Export Excel
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, Staff ID, phone, Service Book No..."
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTeacherDesignationFilter("all")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      teacherDesignationFilter === "all"
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    All ({teachers.length})
                  </button>
                  {teacherDesignations.map((desig) => (
                    <button
                      key={desig}
                      type="button"
                      onClick={() => setTeacherDesignationFilter(desig)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        teacherDesignationFilter === desig
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {desig}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {filteredTeachers.map((t) => {
                  const assignedList = teacherAssignedClassesMap[t.id] || [];
                  const initials = (t.profiles?.full_name || "T")
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();
                  return (
                    <div key={t.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
                      <div className="flex items-start gap-3 min-w-0">
                        {t.profiles?.avatar_url ? (
                          <img
                            src={t.profiles.avatar_url}
                            alt={t.profiles.full_name}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xs font-extrabold text-emerald-800">
                            {initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-sm text-slate-900">
                              {t.profiles?.full_name}
                            </span>
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                              {t.employee_code}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                t.designation === "Head Teacher"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {t.designation || "Teacher"}
                            </span>
                            {t.service_type && (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                  t.service_type === "Permanent"
                                    ? "bg-sky-50 text-sky-800"
                                    : "bg-orange-50 text-orange-800"
                                }`}
                              >
                                {t.service_type}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            User: <strong>{t.profiles?.login_id || t.employee_code}</strong>
                            {t.service_book_no ? ` • SB: ${t.service_book_no}` : ""}
                            {" • "}
                            {t.profiles?.phone || "No phone"}
                            {t.qualification ? ` • ${t.qualification}` : ""}
                          </div>
                          {assignedList.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {assignedList.map((lbl) => (
                                <span
                                  key={lbl}
                                  className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
                                >
                                  {lbl}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewingTeacher(t)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTeacher(t);
                            setTchForm({
                              full_name: t.profiles?.full_name || "",
                              employee_code: t.employee_code,
                              username: t.profiles?.login_id || t.employee_code,
                              email: t.profiles?.email || "",
                              phone: t.profiles?.phone || "",
                              password: "",
                              qualification: t.qualification || "",
                              specialization: t.specialization || "",
                              bio: t.bio || "",
                              avatar_url: t.profiles?.avatar_url || "",
                            });
                          }}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/users", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "delete_user",
                                target_profile_id: t.profile_id,
                              }),
                            });
                            setTeachers((prev) => prev.filter((x) => x.id !== t.id));
                          }}
                          className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredTeachers.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No teachers match the current search or filter.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Assign Teachers to Subjects & Classes */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Assign Teachers to Subjects &amp; Classes
            </h3>
            <form onSubmit={assignSubjectTeacher} className="grid gap-3 sm:grid-cols-4">
              <select
                value={assignForm.teacher_id}
                onChange={(e) => setAssignForm({ ...assignForm, teacher_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.profiles?.full_name}
                  </option>
                ))}
              </select>
              <select
                value={assignForm.class_id}
                onChange={(e) => {
                  const nextClassId = e.target.value;
                  const matchingSub = subjects.find(
                    (s) => s.class_id === nextClassId || !s.class_id
                  );
                  setAssignForm({
                    ...assignForm,
                    class_id: nextClassId,
                    subject_id: matchingSub?.id || "",
                  });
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
                value={assignForm.subject_id}
                onChange={(e) => setAssignForm({ ...assignForm, subject_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {subjects
                  .filter((s) => !assignForm.class_id || s.class_id === assignForm.class_id || !s.class_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.classes?.name || "All Classes"})
                    </option>
                  ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Assign Teacher
              </button>
            </form>

            <div className="divide-y divide-slate-100 text-xs">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2.5">
                  <span>
                    <strong>{a.teachers?.profiles?.full_name}</strong> → {a.classes?.name} •{" "}
                    <span className="font-semibold text-emerald-800">{a.subjects?.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from("teacher_subject_assignments").delete().eq("id", a.id);
                      setAssignments((prev) => prev.filter((x) => x.id !== a.id));
                    }}
                    className="text-rose-600 font-bold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. CLASSES & CLASS TEACHER */}
      {activeTab === "classes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={saveClass}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingClass ? `Edit ${editingClass.name}` : "Add Class & Assign Class Teacher"}
            </h3>
            <input
              type="text"
              required
              placeholder="Class Name (e.g. Grade 3 - Salam)"
              value={clsForm.name}
              onChange={(e) => setClsForm({ ...clsForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Section (Pre-Primary / Primary)"
                value={clsForm.section}
                onChange={(e) => setClsForm({ ...clsForm, section: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Room No"
                value={clsForm.room_number}
                onChange={(e) => setClsForm({ ...clsForm, room_number: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Assign Class Teacher (can add/edit students in this class)
              </label>
              <select
                value={clsForm.class_teacher_id}
                onChange={(e) => setClsForm({ ...clsForm, class_teacher_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                <option value="">— No Class Teacher Yet —</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.profiles?.full_name} ({t.employee_code})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                {editingClass ? "Update Class" : "Create Class"}
              </button>
              {editingClass && (
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">Classes</h3>
            {classes.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-4"
              >
                <div>
                  <div className="font-bold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.section} • {c.room_number || "Room —"} • Class Teacher:{" "}
                    <strong className="text-emerald-800">
                      {c.teachers?.profiles?.full_name || "Unassigned"}
                    </strong>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingClass(c);
                      setClsForm({
                        name: c.name,
                        section: c.section || "",
                        room_number: c.room_number || "",
                        class_teacher_id: c.class_teacher_id || "",
                        display_order: c.display_order,
                      });
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from("classes").delete().eq("id", c.id);
                      setClasses((prev) => prev.filter((x) => x.id !== c.id));
                    }}
                    className="text-rose-600 p-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SUBJECTS */}
      {activeTab === "subjects" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={saveSubject}
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingSubject ? `Edit ${editingSubject.name}` : "Add Subject for Class"}
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Select Class *
              </label>
              <select
                value={subForm.class_id}
                onChange={(e) => setSubForm({ ...subForm, class_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="">All Classes (Shared Core Subject)</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Subject Name *"
              value={subForm.name}
              onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Code (e.g. QRN-108) *"
                value={subForm.code}
                onChange={(e) => setSubForm({ ...subForm, code: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={subForm.category}
                onChange={(e) => setSubForm({ ...subForm, category: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {["Quran & Hifz", "Islamic Studies", "Languages", "Core Academics", "Co-Curricular"].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Subject details..."
              value={subForm.description}
              onChange={(e) => setSubForm({ ...subForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                {editingSubject ? "Update Subject" : "Add Subject"}
              </button>
              {editingSubject && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubject(null);
                    setSubForm({
                      class_id: classes[0]?.id || "",
                      name: "",
                      code: "",
                      category: "Islamic Studies",
                      description: "",
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900">Subjects</h3>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSubjectClassFilter("all")}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    subjectClassFilter === "all"
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  All
                </button>
                {classes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSubjectClassFilter(c.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      subjectClassFilter === c.id
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {subjects
              .filter(
                (s) =>
                  subjectClassFilter === "all" ||
                  s.class_id === subjectClassFilter ||
                  !s.class_id
              )
              .map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {s.name}{" "}
                      <span className="text-xs font-semibold text-emerald-700">({s.code})</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        {s.classes?.name || "All Classes"}
                      </span>
                      <span>{s.category}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubject(s);
                        setSubForm({
                          class_id: s.class_id || "",
                          name: s.name,
                          code: s.code,
                          category: s.category,
                          description: s.description || "",
                        });
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("subjects").delete().eq("id", s.id);
                        setSubjects((prev) => prev.filter((x) => x.id !== s.id));
                      }}
                      className="text-rose-600 p-1.5"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 4. ALL STUDENTS */}
      {activeTab === "students" && (
        <div className="space-y-6">
          <BulkImportPanel
            mode="students"
            classes={classes}
            onImported={({ students: added }) => {
              if (!added || added.length === 0) return;
              setStudents((prev) => [...prev, ...added]);
              const newProfs = added.map((s) => s.profiles).filter((p): p is Profile => Boolean(p));
              if (newProfs.length > 0) setAllProfiles((prev) => [...prev, ...newProfs]);
            }}
          />
          <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={saveStudent}
            autoComplete="off"
            className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingStudent ? `Edit ${editingStudent.profiles?.full_name}` : "Add Student"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Student Name *"
                value={stuForm.full_name}
                onChange={(e) => setStuForm({ ...stuForm, full_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                disabled={Boolean(editingStudent)}
                placeholder="Admission No *"
                value={stuForm.admission_no}
                onChange={(e) => setStuForm({ ...stuForm, admission_no: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
              />
              <input
                type="text"
                required={!editingStudent}
                name="student_custom_username"
                autoComplete="off"
                data-lpignore="true"
                placeholder="Login Username * (e.g. amina.201)"
                value={stuForm.username}
                onChange={(e) => setStuForm({ ...stuForm, username: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {!editingStudent ? (
                <input
                  type="password"
                  required
                  minLength={6}
                  name="student_custom_secret"
                  autoComplete="new-password"
                  data-lpignore="true"
                  placeholder="Password * (6+ chars)"
                  value={stuForm.password}
                  onChange={(e) => setStuForm({ ...stuForm, password: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              ) : (
                <div className="flex items-center text-xs text-slate-500 px-2">
                  Password editable in Edit Passwords tab
                </div>
              )}
              <select
                value={stuForm.class_id}
                onChange={(e) => setStuForm({ ...stuForm, class_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Roll No"
                value={stuForm.roll_no}
                onChange={(e) => setStuForm({ ...stuForm, roll_no: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Guardian Name *"
                value={stuForm.guardian_name}
                onChange={(e) => setStuForm({ ...stuForm, guardian_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Guardian Phone *"
                value={stuForm.guardian_phone}
                onChange={(e) => setStuForm({ ...stuForm, guardian_phone: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {!editingStudent && (
                <input
                  type="email"
                  name="student_contact_email"
                  autoComplete="off"
                  data-lpignore="true"
                  placeholder="Email (optional)"
                  value={stuForm.email}
                  onChange={(e) => setStuForm({ ...stuForm, email: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              )}
              <input
                type="text"
                placeholder="Hifz Level"
                value={stuForm.hifz_level}
                onChange={(e) => setStuForm({ ...stuForm, hifz_level: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={stuForm.gender}
                onChange={(e) =>
                  setStuForm({ ...stuForm, gender: e.target.value as "Boy" | "Girl" })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Boy">Boy</option>
                <option value="Girl">Girl</option>
              </select>
            </div>
            <CloudinaryUpload
              folder="swafwathul-quran/students"
              resourceType="image"
              accept="image/*"
              label="Student Photo"
              currentUrl={stuForm.photo_url}
              onUploaded={(res) => setStuForm((f) => ({ ...f, photo_url: res.url }))}
              onClear={() => setStuForm((f) => ({ ...f, photo_url: "" }))}
              compact
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                {editingStudent ? "Update Student" : "Create Student"}
              </button>
              {editingStudent && (
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Students Directory ({filteredStudents.length})
              </h3>
              <button
                type="button"
                onClick={exportStudentsExcel}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" /> Export Excel
              </button>
            </div>

            {/* Search & Class Filter Pills */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student, admission no, parent, phone..."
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

            {/* Bulk Class Promotion Bar */}
            {classes.length >= 2 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-700" /> Promote Class:
                </span>
                <select
                  value={promoteFromId}
                  onChange={(e) => setPromoteFromId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      From: {c.name}
                    </option>
                  ))}
                </select>
                <span>→</span>
                <select
                  value={promoteToId}
                  onChange={(e) => setPromoteToId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      To: {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={promoteClassStudents}
                  className="rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white hover:bg-emerald-800"
                >
                  Promote All
                </button>
              </div>
            )}

            <div className="divide-y divide-slate-100">
              {filteredStudents.map((st) => (
                <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div
                    onClick={() => setViewingStudent(st)}
                    className="cursor-pointer min-w-0 flex-1"
                  >
                    <div className="font-bold text-sm text-emerald-950 hover:text-emerald-700 truncate">
                      {st.profiles?.full_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      User: <strong>{st.profiles?.login_id || st.admission_no}</strong> •{" "}
                      {st.admission_no} • {st.classes?.name || "Unassigned"} • {st.guardian_phone}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingStudent(st)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStudent(st);
                        setStuForm({
                          full_name: st.profiles?.full_name || "",
                          admission_no: st.admission_no,
                          username: st.profiles?.login_id || st.admission_no,
                          roll_no: st.roll_no || "",
                          class_id: st.class_id || "",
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
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/users", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "delete_user",
                            target_profile_id: st.profile_id,
                          }),
                        });
                        setStudents((prev) => prev.filter((x) => x.id !== st.id));
                      }}
                      className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* 5. CASH & FEE MANAGEMENT */}
      {activeTab === "fees" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-bold text-slate-500">Total Billed</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {formatCurrency(cashStats.total)}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
              <div className="text-xs font-bold text-emerald-800">Collected Cash</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-950">
                {formatCurrency(cashStats.collected)}
              </div>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 shadow-sm">
              <div className="text-xs font-bold text-rose-800">Pending Receivable</div>
              <div className="mt-1 text-2xl font-extrabold text-rose-950">
                {formatCurrency(cashStats.pending)}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Manage Fee Terms */}
            <form
              onSubmit={addFeeTerm}
              className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-slate-900">
                1. Add Fee Term / Category
              </h3>
              <input
                type="text"
                required
                placeholder="Term Title (e.g. Term 1 Tuition / Bus Fee)"
                value={termForm.title}
                onChange={(e) => setTermForm({ ...termForm, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  placeholder="Default Amount (INR)"
                  value={termForm.default_amount}
                  onChange={(e) => setTermForm({ ...termForm, default_amount: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={termForm.due_date}
                  onChange={(e) => setTermForm({ ...termForm, due_date: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="inline h-4 w-4 mr-1" /> Create Fee Term
              </button>

              <div className="pt-2 space-y-1.5 text-xs">
                {feeTerms.map((ft) => (
                  <div
                    key={ft.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <span>
                      <strong>{ft.title}</strong> ({formatCurrency(ft.default_amount)})
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("fee_terms").delete().eq("id", ft.id);
                        setFeeTerms((prev) => prev.filter((x) => x.id !== ft.id));
                      }}
                      className="text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </form>

            {/* Assign Cash to Class or Student */}
            <form
              onSubmit={assignCashToStudents}
              className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 h-fit"
            >
              <h3 className="font-display text-lg font-bold text-slate-900">
                2. Assign Fee to Parents (Class or Individual)
              </h3>
              <div className="flex gap-2">
                {(["class", "student"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCashAssignForm({ ...cashAssignForm, mode: m })}
                    className={`rounded-xl px-4 py-2 text-xs font-bold capitalize ${
                      cashAssignForm.mode === m
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    Assign to {m}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {cashAssignForm.mode === "class" ? (
                  <select
                    value={cashAssignForm.class_id}
                    onChange={(e) =>
                      setCashAssignForm({ ...cashAssignForm, class_id: e.target.value })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={cashAssignForm.student_id}
                    onChange={(e) =>
                      setCashAssignForm({ ...cashAssignForm, student_id: e.target.value })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.profiles?.full_name} ({s.admission_no})
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={cashAssignForm.fee_term_id}
                  onChange={(e) => {
                    const term = feeTerms.find((t) => t.id === e.target.value);
                    setCashAssignForm({
                      ...cashAssignForm,
                      fee_term_id: e.target.value,
                      title: term?.title || cashAssignForm.title,
                      amount: term ? String(term.default_amount) : cashAssignForm.amount,
                      due_date: term?.due_date || cashAssignForm.due_date,
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Custom Fee</option>
                  {feeTerms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({formatCurrency(t.default_amount)})
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  required
                  placeholder="Fee Title"
                  value={cashAssignForm.title}
                  onChange={(e) => setCashAssignForm({ ...cashAssignForm, title: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Amount (INR)"
                  value={cashAssignForm.amount}
                  onChange={(e) => setCashAssignForm({ ...cashAssignForm, amount: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-emerald-950 hover:bg-amber-300"
              >
                Assign Fee Record(s)
              </button>
            </form>
          </div>

          {/* Check / Uncheck Paid Fees */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                3. Parent Payments (Check / Uncheck Paid)
              </h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={feeFilterClass}
                  onChange={(e) => setFeeFilterClass(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="all">All Classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={feeFilterStatus}
                  onChange={(e) =>
                    setFeeFilterStatus(e.target.value as "all" | "paid" | "unpaid")
                  }
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="all">All Status</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredFees.map((fee) => (
                <div
                  key={fee.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {fee.students?.profiles?.full_name}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({fee.students?.classes?.name || "—"})
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      {fee.title} • <strong>{formatCurrency(fee.amount)}</strong>
                      {fee.receipt_no ? ` • Receipt #${fee.receipt_no}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFeePaid(fee)}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                        fee.is_paid
                          ? "bg-emerald-700 text-white"
                          : "border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100"
                      }`}
                    >
                      {fee.is_paid ? (
                        <>
                          <CheckSquare className="h-4 w-4" /> Paid ✓
                        </>
                      ) : (
                        <>
                          <Square className="h-4 w-4" /> Mark Paid
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("student_fees").delete().eq("id", fee.id);
                        setStudentFees((prev) => prev.filter((x) => x.id !== fee.id));
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1.5"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. EDIT PASSWORDS OF OTHERS */}
      {activeTab === "passwords" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                User Password Manager
              </h3>
              <p className="text-xs text-slate-500">
                Super Admin can reset or update passwords for any Teacher, Admin, or Student.
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={pwSearch}
                onChange={(e) => setPwSearch(e.target.value)}
                placeholder="Search by name or ID..."
                className="rounded-xl border border-slate-200 pl-9 pr-4 py-2 text-sm"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {allProfiles
              .filter((p) => {
                const q = pwSearch.toLowerCase();
                return (
                  !q ||
                  p.full_name.toLowerCase().includes(q) ||
                  (p.login_id || "").toLowerCase().includes(q) ||
                  (p.email || "").toLowerCase().includes(q)
                );
              })
              .map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {p.full_name}{" "}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                        {p.role}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      ID: {p.login_id || "—"} • {p.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      name={`pw_reset_${p.id}`}
                      autoComplete="new-password"
                      data-lpignore="true"
                      placeholder="New password (6+ chars)"
                      value={pwTargets[p.id] || ""}
                      onChange={(e) =>
                        setPwTargets((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => changeUserPassword(p.id)}
                      className="rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Update Password
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 7. SCHOOL SETTINGS */}
      {activeTab === "settings" && (
        <form
          onSubmit={saveSchoolSettings}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 max-w-3xl"
        >
          <h3 className="font-display text-lg font-bold text-slate-900">
            School Branding &amp; Hall Ticket Settings
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">School Name</label>
              <input
                type="text"
                value={school.school_name || ""}
                onChange={(e) => setSchool({ ...school, school_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Subtitle</label>
              <input
                type="text"
                value={school.subtitle || ""}
                onChange={(e) => setSchool({ ...school, subtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">Tagline</label>
              <input
                type="text"
                value={school.tagline || ""}
                onChange={(e) => setSchool({ ...school, tagline: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Academic Year</label>
              <input
                type="text"
                value={school.academic_year || ""}
                onChange={(e) => setSchool({ ...school, academic_year: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Principal Name</label>
              <input
                type="text"
                value={school.principal_name || ""}
                onChange={(e) => setSchool({ ...school, principal_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Phone</label>
              <input
                type="text"
                value={school.phone || ""}
                onChange={(e) => setSchool({ ...school, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Email</label>
              <input
                type="email"
                value={school.email || ""}
                onChange={(e) => setSchool({ ...school, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">Address</label>
              <input
                type="text"
                value={school.address || ""}
                onChange={(e) => setSchool({ ...school, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Hall Ticket Default Note
              </label>
              <input
                type="text"
                value={school.hall_ticket_note || ""}
                onChange={(e) => setSchool({ ...school, hall_ticket_note: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                School Logo (Cloudinary)
              </label>
              <CloudinaryUpload
                folder="swafwathul-quran/branding"
                resourceType="image"
                accept="image/*"
                label="Upload School Logo"
                currentUrl={school.logo_url}
                onUploaded={(res) => setSchool({ ...school, logo_url: res.url })}
                onClear={() => setSchool({ ...school, logo_url: null })}
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <Save className="h-4 w-4" /> Save Settings
          </button>
        </form>
      )}

      {viewingStudent && (
        <StudentDetailModal
          student={viewingStudent}
          classes={classes}
          canEdit
          onClose={() => setViewingStudent(null)}
          onUpdated={(upd) => {
            setStudents((prev) => prev.map((s) => (s.id === upd.id ? upd : s)));
            setViewingStudent(upd);
          }}
        />
      )}

      {viewingTeacher && (
        <TeacherDetailModal
          teacher={viewingTeacher}
          assignedClasses={teacherAssignedClassesMap[viewingTeacher.id] || []}
          onClose={() => setViewingTeacher(null)}
          onUpdated={(upd) => {
            setTeachers((prev) => prev.map((t) => (t.id === upd.id ? upd : t)));
            setViewingTeacher(upd);
          }}
        />
      )}
    </PortalShell>
  );
}