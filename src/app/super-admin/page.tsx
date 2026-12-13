import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SuperAdminClient } from "@/components/super-admin/SuperAdminClient";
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

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");
  if (profile.role === "teacher") redirect("/admin");
  if (profile.role !== "super_admin") redirect("/portal");

  const [
    schoolRes,
    teachersRes,
    classesRes,
    subjectsRes,
    assignmentsRes,
    studentsRes,
    feeTermsRes,
    studentFeesRes,
    profilesRes,
  ] = await Promise.all([
    supabase.from("school_settings").select("*").eq("id", 1).single(),
    supabase.from("teachers").select("*, profiles(*)").order("employee_code", { ascending: true }),
    supabase
      .from("classes")
      .select("*, teachers(*, profiles(full_name))")
      .order("display_order", { ascending: true }),
    supabase.from("subjects").select("*, classes(id, name)").order("name", { ascending: true }),
    supabase
      .from("teacher_subject_assignments")
      .select("*, teachers(*, profiles(full_name)), classes(*), subjects(*)"),
    supabase
      .from("students")
      .select("*, profiles(*), classes(*)")
      .order("admission_no", { ascending: true }),
    supabase.from("fee_terms").select("*").order("created_at", { ascending: false }),
    supabase
      .from("student_fees")
      .select("*, students(*, profiles(full_name), classes(name))")
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("*").order("role", { ascending: true }),
  ]);

  return (
    <SuperAdminClient
      profile={profile as Profile}
      initialSchool={(schoolRes.data || {}) as SchoolSettings}
      initialTeachers={(teachersRes.data || []) as unknown as TeacherRow[]}
      initialClasses={(classesRes.data || []) as unknown as ClassRow[]}
      initialSubjects={(subjectsRes.data || []) as SubjectRow[]}
      initialAssignments={(assignmentsRes.data || []) as unknown as TeacherAssignment[]}
      initialStudents={(studentsRes.data || []) as unknown as StudentRow[]}
      initialFeeTerms={(feeTermsRes.data || []) as FeeTermRow[]}
      initialStudentFees={(studentFeesRes.data || []) as unknown as StudentFeeRow[]}
      initialProfiles={(profilesRes.data || []) as Profile[]}
    />
  );
}
