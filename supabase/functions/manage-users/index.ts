import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) return jsonRes({ error: "Missing Authorization header" }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return jsonRes({ error: "Unauthorized" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: callerProfile } = await adminClient
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", userData.user.id)
      .single();

    if (!callerProfile || !callerProfile.is_active) {
      return jsonRes({ error: "Account inactive or missing profile" }, 403);
    }

    const body = await req.json();
    const action = body?.action as string;

    if (action === "create_teacher") {
      if (callerProfile.role !== "super_admin") {
        return jsonRes({ error: "Only Super Admin can create teachers" }, 403);
      }
      const { email, password, full_name, employee_code, phone, qualification, specialization, bio, avatar_url } = body;
      if (!email || !password || !full_name || !employee_code) {
        return jsonRes({ error: "Missing required teacher fields" }, 400);
      }
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: String(email).trim().toLowerCase(),
        password: String(password),
        email_confirm: true,
        app_metadata: { role: "teacher" },
        user_metadata: { full_name },
      });
      if (createErr || !created.user) {
        return jsonRes({ error: createErr?.message || "Failed to create auth user" }, 400);
      }
      const uid = created.user.id;
      const { error: profErr } = await adminClient.from("profiles").insert({
        id: uid,
        login_id: String(employee_code).trim().toUpperCase(),
        email: String(email).trim().toLowerCase(),
        full_name,
        role: "teacher",
        phone: phone || null,
        avatar_url: avatar_url || null,
        is_active: true,
      });
      if (profErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return jsonRes({ error: profErr.message }, 400);
      }
      const { data: teacherRow, error: tchErr } = await adminClient
        .from("teachers")
        .insert({
          profile_id: uid,
          employee_code: String(employee_code).trim().toUpperCase(),
          qualification: qualification || null,
          specialization: specialization || null,
          bio: bio || null,
        })
        .select("*")
        .single();
      if (tchErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return jsonRes({ error: tchErr.message }, 400);
      }
      return jsonRes({ ok: true, profile_id: uid, teacher: teacherRow });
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

      if (callerProfile.role !== "super_admin") {
        if (callerProfile.role !== "teacher" || !class_id) {
          return jsonRes({ error: "Only Super Admin or the Class Teacher can add students" }, 403);
        }
        const { data: tch } = await adminClient
          .from("teachers")
          .select("id")
          .eq("profile_id", callerProfile.id)
          .single();
        const { data: cls } = await adminClient
          .from("classes")
          .select("id, class_teacher_id")
          .eq("id", class_id)
          .single();
        if (!tch || !cls || cls.class_teacher_id !== tch.id) {
          return jsonRes({ error: "You are only allowed to add students to your assigned Class Teacher class" }, 403);
        }
      }

      if (!password || !full_name || !admission_no || !guardian_name || !guardian_phone) {
        return jsonRes({ error: "Missing required student fields" }, 400);
      }
      const cleanAdm = String(admission_no).trim().toUpperCase();
      const studentEmail = email && String(email).trim()
        ? String(email).trim().toLowerCase()
        : cleanAdm.toLowerCase().replace(/[^a-z0-9]/g, "") + "@student.swafwathulquran.edu";

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: studentEmail,
        password: String(password),
        email_confirm: true,
        app_metadata: { role: "student" },
        user_metadata: { full_name },
      });
      if (createErr || !created.user) {
        return jsonRes({ error: createErr?.message || "Failed to create student auth user" }, 400);
      }
      const uid = created.user.id;
      const { error: profErr } = await adminClient.from("profiles").insert({
        id: uid,
        login_id: cleanAdm,
        email: studentEmail,
        full_name,
        role: "student",
        phone: guardian_phone,
        avatar_url: photo_url || null,
        is_active: true,
      });
      if (profErr) {
        await adminClient.auth.admin.deleteUser(uid);
        return jsonRes({ error: profErr.message }, 400);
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
          guardian_name,
          guardian_phone,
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
        return jsonRes({ error: stuErr.message }, 400);
      }
      return jsonRes({ ok: true, profile_id: uid, student: studentRow, email: studentEmail });
    }

    if (action === "update_password") {
      if (callerProfile.role !== "super_admin") {
        return jsonRes({ error: "Only Super Admin can edit passwords of other users" }, 403);
      }
      const { target_profile_id, new_password } = body;
      if (!target_profile_id || !new_password || String(new_password).length < 6) {
        return jsonRes({ error: "Password must be at least 6 characters" }, 400);
      }
      const { error: updErr } = await adminClient.auth.admin.updateUserById(target_profile_id, {
        password: String(new_password),
      });
      if (updErr) return jsonRes({ error: updErr.message }, 400);
      return jsonRes({ ok: true });
    }

    if (action === "toggle_active") {
      if (callerProfile.role !== "super_admin") {
        return jsonRes({ error: "Only Super Admin can change user active status" }, 403);
      }
      const { target_profile_id, is_active } = body;
      const { error: pErr } = await adminClient
        .from("profiles")
        .update({ is_active: Boolean(is_active) })
        .eq("id", target_profile_id);
      if (pErr) return jsonRes({ error: pErr.message }, 400);
      return jsonRes({ ok: true });
    }

    if (action === "delete_user") {
      if (callerProfile.role !== "super_admin") {
        return jsonRes({ error: "Only Super Admin can delete users" }, 403);
      }
      const { target_profile_id } = body;
      if (target_profile_id === callerProfile.id) {
        return jsonRes({ error: "Cannot delete your own Super Admin account" }, 400);
      }
      const { error: dErr } = await adminClient.auth.admin.deleteUser(target_profile_id);
      if (dErr) return jsonRes({ error: dErr.message }, 400);
      return jsonRes({ ok: true });
    }

    return jsonRes({ error: "Unknown action" }, 400);
  } catch (err) {
    return jsonRes({ error: err instanceof Error ? err.message : "Server error" }, 500);
  }
});