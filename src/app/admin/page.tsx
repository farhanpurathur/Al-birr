import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminPanelClient } from "@/components/admin/AdminPanelClient";
import type {
  ActivityRow,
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

export const dynamic = "force-dynamic";

export default async function AdminPanelPage() {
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
  if (profile.role === "student") redirect("/portal");

  const [
    teacherRes,
    classesRes,
    subjectsRes,
    assignmentsRes,
    studentsRes,
    holidaysRes,
    examsRes,
    timetablesRes,
    activitiesRes,
    dailyWorksRes,
    starsRes,
    leaderboardRes,
    specialDaysRes,
    parentTasksRes,
    completionsRes,
    routinesRes,
  ] = await Promise.all([
    supabase.from("teachers").select("*, profiles(*)").eq("profile_id", user.id).maybeSingle(),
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
    supabase.from("holidays").select("*").order("holiday_date", { ascending: false }),
    supabase.from("exams").select("*, classes(name)").order("created_at", { ascending: false }),
    supabase
      .from("exam_timetables")
      .select("*, subjects(*), classes(*)")
      .order("exam_date", { ascending: true }),
    supabase
      .from("activities")
      .select("*, students(*, profiles(full_name))")
      .order("activity_date", { ascending: false })
      .limit(50),
    supabase
      .from("daily_works")
      .select("*, classes(*), subjects(*), teachers(*, profiles(full_name))")
      .order("work_date", { ascending: false })
      .limit(50),
    supabase
      .from("star_entries")
      .select("*, students(*, profiles(full_name))")
      .order("awarded_date", { ascending: false })
      .limit(40),
    supabase.rpc("get_leaderboard", { target_class_id: null }),
    supabase.from("special_days").select("*").order("event_date", { ascending: true }),
    supabase.from("parent_tasks").select("*, classes(name)").order("created_at", { ascending: false }),
    supabase.from("parent_task_completions").select("task_id, completed"),
    supabase.from("daily_routines").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <AdminPanelClient
      profile={profile as Profile}
      currentTeacher={(teacherRes.data || null) as unknown as TeacherRow | null}
      classes={(classesRes.data || []) as unknown as ClassRow[]}
      subjects={(subjectsRes.data || []) as SubjectRow[]}
      assignments={(assignmentsRes.data || []) as unknown as TeacherAssignment[]}
      initialStudents={(studentsRes.data || []) as unknown as StudentRow[]}
      initialHolidays={(holidaysRes.data || []) as HolidayRow[]}
      initialExams={(examsRes.data || []) as unknown as ExamRow[]}
      initialTimetables={(timetablesRes.data || []) as unknown as ExamTimetableRow[]}
      initialActivities={(activitiesRes.data || []) as unknown as ActivityRow[]}
      initialDailyWorks={(dailyWorksRes.data || []) as unknown as DailyWorkRow[]}
      initialStars={(starsRes.data || []) as unknown as StarEntryRow[]}
      initialLeaderboard={(leaderboardRes.data || []) as LeaderboardEntry[]}
      initialSpecialDays={(specialDaysRes.data || []) as SpecialDayRow[]}
      initialParentTasks={(parentTasksRes.data || []) as unknown as ParentTaskRow[]}
      taskCompletions={(completionsRes.data || []) as Array<{ task_id: string; completed: boolean }>}
      initialRoutines={(routinesRes.data || []) as DailyRoutineRow[]}
    />
  );
}
