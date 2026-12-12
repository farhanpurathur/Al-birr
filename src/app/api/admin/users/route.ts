import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, getSupabaseAdmin } from "@/lib/supabase/server";

interface TeacherPayload {
  email?: string;
  password: string;
  full_name: string;
  employee_code: string;
  username?: string;
  phone?: string;
  qualification?: string;
  specialization?: string;
  bio?: string;
  avatar_url?: string;
}

interface StudentPayload {
  email?: string;
  password: string;
  full_name: string;
  admission_no: string;
  username?: string;
  roll_no?: string;
  class_id?: string;
  date_of_birth?: string;
  gender?: string;
  guardian_name: string;
  guardian_phone: string;
  secondary_phone?: string;
  address?: string;
  blood_group?: string;
  photo_url?: string;
  hifz_level?: string;
}

function normalizeUsername(raw: string | undefined, fallback: string): string {
  const base = (raw && raw.trim() ? raw.trim() : fallback.trim()).replace(/\s+/g, "");
  return base;
}

function deriveInternalEmail(username: string, domain: string): string {
  const slug = username.toLowerCase().replace(/[^a-z0-9._-]/g, "");
  return `${slug || "user" + Date.now()}@${domain}`;
}

async function provisionTeacher(adminClient: SupabaseClient, body: TeacherPayload) {
  const {
    email,
    password,
    full_name,
    employee_code,
    username,
    phone,
    qualification,
    specialization,
    bio,
    avatar_url,
  } = body;

  if (!password || String(password).length < 6 || !full_name || !employee_code) {
    throw new Error("Full Name, Staff/Employee Code, and Password (6+ chars) are required.");
  }

  const cleanCode = String(employee_code).trim().toUpperCase();
  const cleanUsername = normalizeUsername(username, cleanCode);
  const cleanEmail =
    email && String(email).trim()
      ? String(email).trim().toLowerCase()
      : deriveInternalEmail(cleanUsername, "teacher.swafwathulquran.edu");

  const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
    email: cleanEmail,
    password: String(password),
    email_confirm: true,
    app_metadata: { role: "teacher" },
    user_metadata: { full_name: String(full_name).trim() },
  });

  if (createErr || !created.user) {
    throw new Error(createErr?.message || "Failed to create teacher auth account.");
  }

  const uid = created.user.id;
  const { error: profErr } = await adminClient.from("profiles").insert({
    id: uid,
    login_id: cleanUsername,
    email: cleanEmail,
    full_name: String(full_name).trim(),
    role: "teacher",
    phone: phone || null,
    avatar_url: avatar_url || null,
    is_active: true,
  });

  if (profErr) {
    await adminClient.auth.admin.deleteUser(uid);
    throw new Error(profErr.message);
  }

  const { data: teacherRow, error: tchErr } = await adminClient
    .from("teachers")
    .insert({
      profile_id: uid,
      employee_code: cleanCode,
      qualification: qualification || null,
      specialization: specialization || null,
      bio: bio || null,
    })
    .select("*, profiles(*)")
    .single();

  if (tchErr) {
    await adminClient.auth.admin.deleteUser(uid);
    throw new Error(tchErr.message);
  }

  return teacherRow;
}

async function provisionStudent(
  adminClient: SupabaseClient,
  body: StudentPayload,
  allowedClassIds: Set<string> | null
) {
  const {
    email,
    password,
    full_name,
    admission_no,
    username,
    roll_no,
    class_id,
    date_of_birth,
    gender,
    guardian_name,
    guardian_phone,
    secondary_phone,
    address,
    blood_group,
    photo_url,
    hifz_level,
  } = body;

  if (allowedClassIds !== null) {
    if (!class_id || !allowedClassIds.has(class_id)) {
      throw new Error("Teachers can only add students to their assigned Class Teacher class.");
    }
  }

  if (!password || String(password).length < 6 || !full_name || !admission_no || !guardian_name || !guardian_phone) {
    throw new Error(
      "Full Name, Admission No, Guardian Name, Guardian Phone, and Password (6+ chars) are required."
    );
  }

  const cleanAdm = String(admission_no).trim().toUpperCase();
  const cleanUsername = normalizeUsername(username, cleanAdm);
  const studentEmail =
    email && String(email).trim()
      ? String(email).trim().toLowerCase()
      : deriveInternalEmail(cleanUsername, "student.swafwathulquran.edu");

  const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
    email: studentEmail,
    password: String(password),
    email_confirm: true,
    app_metadata: { role: "student" },
    user_metadata: { full_name: String(full_name).trim() },
  });

  if (createErr || !created.user) {
    throw new Error(createErr?.message || "Failed to create student auth account.");
  }

  const uid = created.user.id;
  const { error: profErr } = await adminClient.from("profiles").insert({
    id: uid,
    login_id: cleanUsername,
    email: studentEmail,
    full_name: String(full_name).trim(),
    role: "student",
    phone: String(guardian_phone).trim(),
    avatar_url: photo_url || null,
    is_active: true,
  });

  if (profErr) {
    await adminClient.auth.admin.deleteUser(uid);
    throw new Error(profErr.message);
  }

  const { data: studentRow, error: stuErr } = await adminClient
    .from("students")
    .insert({
      profile_id: uid,
      admission_no: cleanAdm,
      roll_no: roll_no || null,
      class_id: class_id || null,
      date_of_birth: date_of_birth || null,
      gender: gender === "Girl" ? "Girl" : gender === "Boy" ? "Boy" : null,
      guardian_name: String(guardian_name).trim(),
      guardian_phone: String(guardian_phone).trim(),
      secondary_phone: secondary_phone || null,
      address: address || null,
      blood_group: blood_group || null,
      photo_url: photo_url || null,
      hifz_level: hifz_level || "Amma Juz",
    })
    .select("*, profiles(*), classes(*)")
    .single();

  if (stuErr) {
    await adminClient.auth.admin.deleteUser(uid);
    throw new Error(stuErr.message);
  }

  return studentRow;
}

async function getTeacherAllowedClassIds(
  adminClient: SupabaseClient,
  callerProfileId: string
): Promise<Set<string>> {
  const { data: tch } = await adminClient
    .from("teachers")
    .select("id")
    .eq("profile_id", callerProfileId)
    .single();
  if (!tch) return new Set();

  const { data: clsRows } = await adminClient
    .from("classes")
    .select("id")
    .eq("class_teacher_id", tch.id);

  return new Set((clsRows || []).map((c) => c.id));
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = getSupabaseAdmin();
    if (!adminClient) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is not configured in .env.local yet. Add it from Supabase Dashboard → Project Settings → API to create users and reset passwords.",
        },
        { status: 503 }
      );
    }

    const { data: caller } = await adminClient
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", user.id)
      .single();

    if (!caller || !caller.is_active) {
      return NextResponse.json({ error: "Inactive account or missing profile." }, { status: 403 });
    }

    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "create_teacher") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can create teachers." }, { status: 403 });
      }
      try {
        const teacher = await provisionTeacher(adminClient, body);
        return NextResponse.json({ ok: true, teacher });
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Failed to create teacher" },
          { status: 400 }
        );
      }
    }

    if (action === "bulk_create_teachers") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can bulk import teachers." }, { status: 403 });
      }
      const rows = Array.isArray(body?.rows) ? (body.rows as TeacherPayload[]) : [];
      if (rows.length === 0) {
        return NextResponse.json({ error: "No teacher rows provided." }, { status: 400 });
      }
      const created: unknown[] = [];
      const failures: Array<{ row: number; identifier: string; error: string }> = [];

      for (let i = 0; i < rows.length; i++) {
        const item = rows[i];
        try {
          const teacher = await provisionTeacher(adminClient, item);
          created.push(teacher);
        } catch (err) {
          failures.push({
            row: i + 1,
            identifier: item.username || item.employee_code || item.full_name || `Row ${i + 1}`,
            error: err instanceof Error ? err.message : "Failed",
          });
        }
      }
      return NextResponse.json({ ok: true, created, failures });
    }

    if (action === "update_teacher") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can edit teachers." }, { status: 403 });
      }
      const { teacher_id, profile_id, full_name, username, phone, qualification, specialization, bio, avatar_url } = body;
      if (!teacher_id || !profile_id || !full_name) {
        return NextResponse.json({ error: "Missing teacher identifiers." }, { status: 400 });
      }
      const profileUpdate: Record<string, string | null> = {
        full_name: String(full_name).trim(),
        phone: phone || null,
        avatar_url: avatar_url || null,
      };
      if (username && String(username).trim()) {
        profileUpdate.login_id = String(username).trim().replace(/\s+/g, "");
      }
      const { error: pErr } = await adminClient
        .from("profiles")
        .update(profileUpdate)
        .eq("id", profile_id);
      if (pErr) return NextResponse.json({ error: pErr.message }, { status: 400 });

      const { data: updated, error: tErr } = await adminClient
        .from("teachers")
        .update({
          qualification: qualification || null,
          specialization: specialization || null,
          bio: bio || null,
        })
        .eq("id", teacher_id)
        .select("*, profiles(*)")
        .single();
      if (tErr) return NextResponse.json({ error: tErr.message }, { status: 400 });

      return NextResponse.json({ ok: true, teacher: updated });
    }

    if (action === "create_student") {
      let allowedClassIds: Set<string> | null = null;
      if (caller.role !== "super_admin") {
        if (caller.role !== "teacher") {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
        allowedClassIds = await getTeacherAllowedClassIds(adminClient, caller.id);
      }
      try {
        const student = await provisionStudent(adminClient, body, allowedClassIds);
        return NextResponse.json({ ok: true, student });
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Failed to create student" },
          { status: 400 }
        );
      }
    }

    if (action === "bulk_create_students") {
      let allowedClassIds: Set<string> | null = null;
      if (caller.role !== "super_admin") {
        if (caller.role !== "teacher") {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
        allowedClassIds = await getTeacherAllowedClassIds(adminClient, caller.id);
        if (allowedClassIds.size === 0) {
          return NextResponse.json(
            { error: "Only Super Admin or assigned Class Teachers can bulk import students." },
            { status: 403 }
          );
        }
      }

      const rows = Array.isArray(body?.rows) ? (body.rows as StudentPayload[]) : [];
      if (rows.length === 0) {
        return NextResponse.json({ error: "No student rows provided." }, { status: 400 });
      }

      const created: unknown[] = [];
      const failures: Array<{ row: number; identifier: string; error: string }> = [];

      for (let i = 0; i < rows.length; i++) {
        const item = rows[i];
        try {
          const student = await provisionStudent(adminClient, item, allowedClassIds);
          created.push(student);
        } catch (err) {
          failures.push({
            row: i + 1,
            identifier: item.username || item.admission_no || item.full_name || `Row ${i + 1}`,
            error: err instanceof Error ? err.message : "Failed",
          });
        }
      }

      return NextResponse.json({ ok: true, created, failures });
    }

    if (action === "update_student") {
      const {
        student_id,
        profile_id,
        full_name,
        username,
        roll_no,
        class_id,
        date_of_birth,
        gender,
        guardian_name,
        guardian_phone,
        secondary_phone,
        address,
        blood_group,
        photo_url,
        hifz_level,
      } = body;

      if (!student_id || !profile_id || !full_name || !guardian_name || !guardian_phone) {
        return NextResponse.json({ error: "Missing required student fields." }, { status: 400 });
      }

      const { data: existingStu } = await adminClient
        .from("students")
        .select("id, class_id")
        .eq("id", student_id)
        .single();

      if (!existingStu) {
        return NextResponse.json({ error: "Student not found." }, { status: 404 });
      }

      if (caller.role !== "super_admin") {
        if (caller.role !== "teacher") {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
        const allowed = await getTeacherAllowedClassIds(adminClient, caller.id);
        const targetClassId = class_id || existingStu.class_id;
        if (!targetClassId || !allowed.has(targetClassId)) {
          return NextResponse.json(
            { error: "Class Teachers can only edit students in their assigned class." },
            { status: 403 }
          );
        }
      }

      const profileUpdate: Record<string, string | null> = {
        full_name: String(full_name).trim(),
        phone: String(guardian_phone).trim(),
        avatar_url: photo_url || null,
      };
      if (username && String(username).trim()) {
        profileUpdate.login_id = String(username).trim().replace(/\s+/g, "");
      }

      const { error: pErr } = await adminClient
        .from("profiles")
        .update(profileUpdate)
        .eq("id", profile_id);
      if (pErr) return NextResponse.json({ error: pErr.message }, { status: 400 });

      const { data: updatedStu, error: sErr } = await adminClient
        .from("students")
        .update({
          roll_no: roll_no || null,
          class_id: class_id || null,
          date_of_birth: date_of_birth || null,
          gender: gender || null,
          guardian_name: String(guardian_name).trim(),
          guardian_phone: String(guardian_phone).trim(),
          secondary_phone: secondary_phone || null,
          address: address || null,
          blood_group: blood_group || null,
          photo_url: photo_url || null,
          hifz_level: hifz_level || "Amma Juz",
        })
        .eq("id", student_id)
        .select("*, profiles(*), classes(*)")
        .single();

      if (sErr) return NextResponse.json({ error: sErr.message }, { status: 400 });
      return NextResponse.json({ ok: true, student: updatedStu });
    }

    if (action === "update_password") {
      if (caller.role !== "super_admin") {
        return NextResponse.json(
          { error: "Only Super Admin can change other users' passwords." },
          { status: 403 }
        );
      }
      const { target_profile_id, new_password } = body;
      if (!target_profile_id || !new_password || String(new_password).length < 6) {
        return NextResponse.json(
          { error: "Target user and a password of at least 6 characters are required." },
          { status: 400 }
        );
      }

      const { error: updErr } = await adminClient.auth.admin.updateUserById(
        String(target_profile_id),
        { password: String(new_password) }
      );
      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_active") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can change account status." }, { status: 403 });
      }
      const { target_profile_id, is_active } = body;
      const { error } = await adminClient
        .from("profiles")
        .update({ is_active: Boolean(is_active) })
        .eq("id", String(target_profile_id));
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_user") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can delete users." }, { status: 403 });
      }
      const { target_profile_id } = body;
      if (target_profile_id === caller.id) {
        return NextResponse.json({ error: "Cannot delete your own Super Admin account." }, { status: 400 });
      }
      const { error } = await adminClient.auth.admin.deleteUser(String(target_profile_id));
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
