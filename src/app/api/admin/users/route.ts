import { NextResponse } from "next/server";
import { createClient, getSupabaseAdmin } from "@/lib/supabase/server";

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
      const {
        email,
        password,
        full_name,
        employee_code,
        phone,
        qualification,
        specialization,
        bio,
        avatar_url,
      } = body;

      if (!email || !password || !full_name || !employee_code) {
        return NextResponse.json(
          { error: "Name, Employee Code, Email, and Password are required." },
          { status: 400 }
        );
      }

      const cleanEmail = String(email).trim().toLowerCase();
      const cleanCode = String(employee_code).trim().toUpperCase();

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: cleanEmail,
        password: String(password),
        email_confirm: true,
        app_metadata: { role: "teacher" },
        user_metadata: { full_name },
      });

      if (createErr || !created.user) {
        return NextResponse.json(
          { error: createErr?.message || "Failed to create teacher auth account." },
          { status: 400 }
        );
      }

      const uid = created.user.id;
      const { error: profErr } = await adminClient.from("profiles").insert({
        id: uid,
        login_id: cleanCode,
        email: cleanEmail,
        full_name: String(full_name).trim(),
        role: "teacher",
        phone: phone || null,
        avatar_url: avatar_url || null,
        is_active: true,
      });

      if (profErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return NextResponse.json({ error: profErr.message }, { status: 400 });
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
        .select("*")
        .single();

      if (tchErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return NextResponse.json({ error: tchErr.message }, { status: 400 });
      }

      return NextResponse.json({ ok: true, teacher: teacherRow });
    }

    if (action === "update_teacher") {
      if (caller.role !== "super_admin") {
        return NextResponse.json({ error: "Only Super Admin can edit teachers." }, { status: 403 });
      }
      const { teacher_id, profile_id, full_name, phone, qualification, specialization, bio, avatar_url } = body;
      if (!teacher_id || !profile_id || !full_name) {
        return NextResponse.json({ error: "Missing teacher identifiers." }, { status: 400 });
      }
      const { error: pErr } = await adminClient
        .from("profiles")
        .update({
          full_name: String(full_name).trim(),
          phone: phone || null,
          avatar_url: avatar_url || null,
        })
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
      const {
        email,
        password,
        full_name,
        admission_no,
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

      if (caller.role !== "super_admin") {
        if (caller.role !== "teacher" || !class_id) {
          return NextResponse.json(
            { error: "Only Super Admin or the Class Teacher can add students." },
            { status: 403 }
          );
        }
        const { data: tch } = await adminClient
          .from("teachers")
          .select("id")
          .eq("profile_id", caller.id)
          .single();
        const { data: cls } = await adminClient
          .from("classes")
          .select("id, class_teacher_id")
          .eq("id", class_id)
          .single();

        if (!tch || !cls || cls.class_teacher_id !== tch.id) {
          return NextResponse.json(
            { error: "Teachers can only add students to the class where they are assigned as Class Teacher." },
            { status: 403 }
          );
        }
      }

      if (!password || !full_name || !admission_no || !guardian_name || !guardian_phone) {
        return NextResponse.json(
          { error: "Full name, Admission No, Guardian name, Guardian phone, and Password are required." },
          { status: 400 }
        );
      }

      const cleanAdm = String(admission_no).trim().toUpperCase();
      const studentEmail =
        email && String(email).trim()
          ? String(email).trim().toLowerCase()
          : `${cleanAdm.toLowerCase().replace(/[^a-z0-9]/g, "")}@student.swafwathulquran.edu`;

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: studentEmail,
        password: String(password),
        email_confirm: true,
        app_metadata: { role: "student" },
        user_metadata: { full_name },
      });

      if (createErr || !created.user) {
        return NextResponse.json(
          { error: createErr?.message || "Failed to create student auth account." },
          { status: 400 }
        );
      }

      const uid = created.user.id;
      const { error: profErr } = await adminClient.from("profiles").insert({
        id: uid,
        login_id: cleanAdm,
        email: studentEmail,
        full_name: String(full_name).trim(),
        role: "student",
        phone: guardian_phone,
        avatar_url: photo_url || null,
        is_active: true,
      });

      if (profErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return NextResponse.json({ error: profErr.message }, { status: 400 });
      }

      const { data: studentRow, error: stuErr } = await adminClient
        .from("students")
        .insert({
          profile_id: uid,
          admission_no: cleanAdm,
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
        .select("*")
        .single();

      if (stuErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return NextResponse.json({ error: stuErr.message }, { status: 400 });
      }

      return NextResponse.json({ ok: true, student: studentRow, email: studentEmail });
    }

    if (action === "update_student") {
      const {
        student_id,
        profile_id,
        full_name,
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
        const { data: tch } = await adminClient
          .from("teachers")
          .select("id")
          .eq("profile_id", caller.id)
          .single();
        const targetClassId = class_id || existingStu.class_id;
        const { data: cls } = await adminClient
          .from("classes")
          .select("id, class_teacher_id")
          .eq("id", targetClassId)
          .single();

        if (!tch || !cls || cls.class_teacher_id !== tch.id) {
          return NextResponse.json(
            { error: "Class Teachers can only edit students in their assigned class." },
            { status: 403 }
          );
        }
      }

      const { error: pErr } = await adminClient
        .from("profiles")
        .update({
          full_name: String(full_name).trim(),
          phone: String(guardian_phone).trim(),
          avatar_url: photo_url || null,
        })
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