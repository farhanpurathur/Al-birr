"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Lock,
  UserCheck,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ShieldPlus,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getRoleHomePath } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [setupName, setSetupName] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPhone, setSetupPhone] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupSuccess, setSetupSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkSetup() {
      const { data } = await supabase.rpc("needs_initial_setup");
      if (active && data === true) {
        setNeedsSetup(true);
      }
    }
    checkSetup();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const cleanId = identifier.trim();
      let emailToUse = cleanId;

      if (!cleanId.includes("@")) {
        const { data: resolvedEmail, error: rpcErr } = await supabase.rpc("resolve_login_email", {
          identifier: cleanId,
        });
        if (rpcErr || !resolvedEmail) {
          throw new Error(
            "No active account found for that Admission No / Staff ID. Try your full email or contact Super Admin."
          );
        }
        emailToUse = resolvedEmail;
      }

      const { data: authData, error: signErr } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });

      if (signErr || !authData.user) {
        throw new Error(signErr?.message || "Invalid credentials");
      }

      const { data: profile, error: profErr } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", authData.user.id)
        .single();

      if (profErr || !profile) {
        throw new Error("Account profile not found. Please contact Super Admin.");
      }
      if (!profile.is_active) {
        await supabase.auth.signOut();
        throw new Error("This account has been deactivated by Super Admin.");
      }

      router.push(getRoleHomePath(profile.role));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleInitialSetup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSetupSuccess(null);
    setLoading(true);

    try {
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: setupEmail.trim().toLowerCase(),
        password: setupPassword,
        options: {
          data: { full_name: setupName.trim() },
        },
      });
      if (signUpErr || !signUpData.user) {
        throw new Error(signUpErr?.message || "Could not create Super Admin account.");
      }

      if (!signUpData.session) {
        setSetupSuccess(
          "Account created! Check your email to confirm, then sign in here and claim Super Admin."
        );
        setSetupMode(false);
        return;
      }

      const { error: claimErr } = await supabase.rpc("bootstrap_first_super_admin", {
        p_full_name: setupName.trim(),
        p_phone: setupPhone.trim() || null,
      });
      if (claimErr) throw new Error(claimErr.message);

      router.push("/super-admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen islamic-pattern flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-100 hover:text-amber-300 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Swafwathul Quran Home
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white shadow-2xl">
          <div className="bg-gradient-to-r from-emerald-800 to-emerald-950 px-6 py-7 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-emerald-950 shadow">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold">Swafwathul Quran</h1>
                <p className="text-xs font-medium text-emerald-200">
                  Al Birr School • Unified Portal Sign In
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {needsSetup && !setupMode && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldPlus className="h-4 w-4 text-amber-700" />
                  First-Time School Setup Available
                </div>
                <p className="text-amber-900/80">
                  No Super Admin exists yet. Create the main Super Admin account (ADMIN-01) to start
                  adding teachers, classes, and students.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSetupMode(true);
                  }}
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                >
                  Create First Super Admin
                </button>
              </div>
            )}

            {setupSuccess && (
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{setupSuccess}</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!setupMode ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Username, Admission No, Staff ID, or Email
                  </label>
                  <div className="relative">
                    <UserCheck className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. amina.201, STD-101, TCH-01 or email"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Signing In..." : "Sign In to Portal"}
                </button>

                <p className="text-center text-xs text-slate-500">
                  One login for everyone—students, parents, teachers, and admins are redirected to
                  their own portal automatically.
                </p>
              </form>
            ) : (
              <form onSubmit={handleInitialSetup} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Initialize Super Admin
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSetupMode(false)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Back to Login
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Full Name</label>
                  <input
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="Principal / Administrator Name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="admin@swafwathulquran.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Phone</label>
                  <input
                    type="tel"
                    value={setupPhone}
                    onChange={(e) => setSetupPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-amber-400 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Creating Super Admin..." : "Create Super Admin & Enter"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
