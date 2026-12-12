import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StudentPortalClient } from "@/components/portal/StudentPortalClient";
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

export const dynamic = "force-dynamic";

export default async function StudentPortalPage() {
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
  if (profile.role === "super_admin") redirect("/super-admin");
  if (profile.role === "teacher") redirect("/admin");

  const { data: student } = await supabase
    .from("students")
    .select("*, classes(*, teachers(*, profiles(full_name, phone)))")
    .eq("profile_id", user.id)
    .single();

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Student Profile Pending
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your login account is active, but your student admission record has not been linked yet.
            Please contact your Class Teacher or Super Admin.
          </p>
        </div>
      </div>
    );
  }

  const [
    schoolRes,
    attendanceRes,
    holidaysRes,
    examsRes,
    timetablesRes,
    resultsRes,
    activitiesRes,
    dailyWorksRes,
    starsRes,
    leaderboardRes,
    feesRes,
    specialDaysRes,
    parentTasksRes,
    taskCompletionsRes,
    routinesRes,
  ] = await Promise.all([
    supabase.from("school_settings").select("*").eq("id", 1).single(),
    supabase
      .from("attendance")
      .select("*")
      .eq("student_id", student.id)
      .order("attendance_date", { ascending: false }),
    supabase.from("holidays").select("*").order("holiday_date", { ascending: false }),
    supabase.from("exams").select("*").order("start_date", { ascending: false }),
    student.class_id
      ? supabase
          .from("exam_timetables")
          .select("*, subjects(*), classes(*)")
          .eq("class_id", student.class_id)
          .order("exam_date", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      .from("exam_results")
      .select("*, subjects(*), exams(*)")
      .eq("student_id", student.id),
    supabase
      .from("activities")
      .select("*")
      .eq("student_id", student.id)
      .order("activity_date", { ascending: false }),
    student.class_id
      ? supabase
          .from("daily_works")
          .select("*, subjects(*), teachers(*, profiles(full_name))")
          .eq("class_id", student.class_id)
          .order("work_date", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from("star_entries")
      .select("*")
      .eq("student_id", student.id)
      .order("awarded_date", { ascending: false }),
    supabase.rpc("get_leaderboard", { target_class_id: null }),
    supabase
      .from("student_fees")
      .select("*")
      .eq("student_id", student.id)
      .order("due_date", { ascending: true }),
    supabase.from("special_days").select("*").order("event_date", { ascending: true }),
    supabase.from("parent_tasks").select("*, classes(name)").order("created_at", { ascending: false }),
    supabase
      .from("parent_task_completions")
      .select("*")
      .eq("student_id", student.id),
    supabase.from("daily_routines").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <StudentPortalClient
      initialProfile={profile as Profile}
      initialStudent={student as unknown as StudentRow}
      school={(schoolRes.data || {}) as SchoolSettings}
      attendance={(attendanceRes.data || []) as AttendanceRow[]}
      holidays={(holidaysRes.data || []) as HolidayRow[]}
      exams={(examsRes.data || []) as ExamRow[]}
      timetables={(timetablesRes.data || []) as unknown as ExamTimetableRow[]}
      results={(resultsRes.data || []) as unknown as ExamResultRow[]}
      activities={(activitiesRes.data || []) as ActivityRow[]}
      dailyWorks={(dailyWorksRes.data || []) as unknown as DailyWorkRow[]}
      stars={(starsRes.data || []) as StarEntryRow[]}
      leaderboard={(leaderboardRes.data || []) as LeaderboardEntry[]}
      fees={(feesRes.data || []) as StudentFeeRow[]}
      specialDays={(specialDaysRes.data || []) as SpecialDayRow[]}
      parentTasks={(parentTasksRes.data || []) as unknown as ParentTaskRow[]}
      initialCompletions={(taskCompletionsRes.data || []) as ParentTaskCompletionRow[]}
      routines={(routinesRes.data || []) as DailyRoutineRow[]}
    />
  );
}