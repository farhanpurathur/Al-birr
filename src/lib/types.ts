export type UserRole = "super_admin" | "teacher" | "student";

export interface SchoolSettings {
  id: number;
  school_name: string;
  subtitle: string;
  tagline: string;
  academic_year: string;
  timezone: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  principal_name: string | null;
  hall_ticket_note: string | null;
}

export interface Profile {
  id: string;
  login_id: string | null;
  email: string | null;
  full_name: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TeacherRow {
  id: string;
  profile_id: string;
  employee_code: string;
  qualification: string | null;
  specialization: string | null;
  joining_date: string | null;
  bio: string | null;
  designation?: string | null;
  service_type?: string | null;
  service_book_no?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  district?: string | null;
  address?: string | null;
  remarks?: string | null;
  documents?: StudentDocument[];
  profiles?: Profile;
}

export interface ClassRow {
  id: string;
  name: string;
  section: string | null;
  room_number: string | null;
  class_teacher_id: string | null;
  display_order: number;
  teachers?: TeacherRow | null;
}

export interface SubjectRow {
  id: string;
  class_id: string | null;
  name: string;
  code: string;
  category: string;
  description: string | null;
  classes?: ClassRow | null;
}

export interface TeacherAssignment {
  id: string;
  teacher_id: string;
  class_id: string;
  subject_id: string;
  teachers?: TeacherRow;
  classes?: ClassRow;
  subjects?: SubjectRow;
}

export interface StudentDocument {
  type: string;
  url: string;
  name?: string;
  remarks?: string;
  status?: string;
}

export interface StudentRow {
  id: string;
  profile_id: string;
  admission_no: string;
  roll_no: string | null;
  class_id: string | null;
  division?: string | null;
  admission_type?: string | null;
  date_of_birth: string | null;
  gender: "Boy" | "Girl" | null;
  guardian_name: string;
  guardian_phone: string;
  secondary_phone: string | null;
  address: string | null;
  blood_group: string | null;
  photo_url: string | null;
  hifz_level: string | null;
  health_notes?: string | null;
  documents?: StudentDocument[];
  profiles?: Profile;
  classes?: ClassRow | null;
}

export interface HolidayRow {
  id: string;
  holiday_date: string;
  title: string;
  holiday_type: "Islamic" | "Public" | "School" | "Vacation";
  description: string | null;
}

export interface AttendanceRow {
  id: string;
  student_id: string;
  class_id: string;
  attendance_date: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string | null;
  marked_by: string | null;
}

export interface FeeTermRow {
  id: string;
  title: string;
  academic_year: string;
  default_amount: number;
  due_date: string | null;
  description: string | null;
}

export interface StudentFeeRow {
  id: string;
  student_id: string;
  fee_term_id: string | null;
  title: string;
  amount: number;
  due_date: string | null;
  is_paid: boolean;
  paid_at: string | null;
  payment_method: string | null;
  receipt_no: string | null;
  notes: string | null;
  students?: StudentRow;
}

export interface ExamRow {
  id: string;
  title: string;
  academic_year: string;
  class_id: string | null;
  start_date: string | null;
  end_date: string | null;
  is_timetable_published: boolean;
  is_results_published: boolean;
  hall_ticket_enabled: boolean;
  instructions: string | null;
  classes?: ClassRow | null;
}

export interface ExamTimetableRow {
  id: string;
  exam_id: string;
  class_id: string;
  subject_id: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room: string | null;
  max_marks: number;
  subjects?: SubjectRow;
  classes?: ClassRow;
}

export interface ExamResultRow {
  id: string;
  exam_id: string;
  student_id: string;
  subject_id: string;
  marks_obtained: number | null;
  max_marks: number;
  grade: string | null;
  is_absent: boolean;
  remarks: string | null;
  subjects?: SubjectRow;
  exams?: ExamRow;
}

export interface ActivityRow {
  id: string;
  student_id: string;
  class_id: string | null;
  category:
    | "Academic"
    | "Quran & Hifz"
    | "Achievement"
    | "Co-Curricular"
    | "Out of Focus"
    | "Character & Akhlaq";
  title: string;
  description: string | null;
  media_url: string | null;
  media_type: string | null;
  activity_date: string;
  students?: StudentRow;
}

export interface AttachmentItem {
  url: string;
  type: "image" | "video" | "pdf" | "audio" | "file";
  name: string;
  public_id?: string;
}

export interface DailyWorkRow {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string | null;
  work_date: string;
  due_date: string | null;
  title: string;
  description: string | null;
  voice_url: string | null;
  attachments: AttachmentItem[];
  classes?: ClassRow;
  subjects?: SubjectRow;
  teachers?: TeacherRow;
}

export interface StarEntryRow {
  id: string;
  student_id: string;
  stars: number;
  reason: string;
  category: string;
  awarded_date: string;
  students?: StudentRow;
}

export interface LeaderboardEntry {
  student_id: string;
  full_name: string;
  admission_no: string;
  class_id: string | null;
  class_name: string | null;
  photo_url: string | null;
  total_stars: number;
}

export interface SpecialDayRow {
  id: string;
  title: string;
  event_date: string;
  category: string;
  description: string | null;
  banner_url: string | null;
  is_public: boolean;
}

export interface ParentTaskRow {
  id: string;
  title: string;
  description: string | null;
  class_id: string | null;
  student_id: string | null;
  due_date: string | null;
  attachment_url: string | null;
  classes?: ClassRow | null;
}

export interface ParentTaskCompletionRow {
  id: string;
  task_id: string;
  student_id: string;
  completed: boolean;
  parent_note: string | null;
  completed_at: string;
}

export interface DailyRoutineRow {
  id: string;
  class_id: string | null;
  time_slot: string;
  title: string;
  description: string | null;
  icon_tag: string | null;
  sort_order: number;
}