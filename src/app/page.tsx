import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  ArrowRight,
  Mic,
  FileCheck2,
  CreditCard,
  Award,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getGregorianDateLabel, getHijriDateLabel } from "@/lib/utils";
import type { DailyRoutineRow, SchoolSettings, SpecialDayRow } from "@/lib/types";

export const dynamic = "force-dynamic";

interface PublicHomeSummary {
  school: SchoolSettings | null;
  stats: {
    students: number;
    teachers: number;
    classes: number;
    subjects: number;
  };
  special_days: SpecialDayRow[];
  routines: DailyRoutineRow[];
  top_stars: Array<{
    first_name: string;
    class_name: string | null;
    total_stars: number;
  }>;
}

export default async function HomePage() {
  const supabase = await createClient();
  const [{ data: summaryRaw }, { data: authData }] = await Promise.all([
    supabase.rpc("get_public_home_summary"),
    supabase.auth.getUser(),
  ]);

  const summary = (summaryRaw || {}) as PublicHomeSummary;
  const school = summary.school || {
    id: 1,
    school_name: "Swafwathul Quran",
    subtitle: "Al Birr Islamic School",
    tagline: "Shaping Future Generations with Faith and Knowledge",
    academic_year: "2026-2027",
    timezone: "Asia/Kolkata",
    address: "Al Birr Campus, Kerala",
    phone: "+91 90000 00000",
    email: "info@swafwathulquran.edu",
    logo_url: null,
    principal_name: "Usthad Abdul Rahman",
    hall_ticket_note: null,
  };

  let portalHref = "/login";
  let portalLabel = "Student Portal";
  if (authData?.user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .single();
    if (prof?.role === "super_admin") {
      portalHref = "/super-admin";
      portalLabel = "Super Admin Console";
    } else if (prof?.role === "teacher") {
      portalHref = "/admin";
      portalLabel = "Teacher / Admin Panel";
    } else {
      portalHref = "/portal";
      portalLabel = "Open Student Portal";
    }
  }

  const hijriDate = getHijriDateLabel();
  const gregDate = getGregorianDateLabel();
  const stats = summary.stats || { students: 0, teachers: 0, classes: 0, subjects: 0 };
  const specialDays = summary.special_days || [];
  const routines = summary.routines || [];
  const topStars = summary.top_stars || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Announcement & Date Bar */}
      <div className="bg-emerald-950 text-emerald-100 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-arabic text-sm text-amber-300">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </span>
            <span className="hidden sm:inline text-emerald-700">|</span>
            <span className="hidden sm:inline text-emerald-200">
              {hijriDate ? `${hijriDate} • ` : ""}
              {gregDate}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-emerald-200/90">Academic Year {school.academic_year}</span>
            <a
              href="https://albirrschools.org/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition"
            >
              Al Birr Network <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            {school.logo_url ? (
              <img
                src={school.logo_url}
                alt={school.school_name}
                className="h-11 w-11 rounded-2xl object-cover ring-2 ring-emerald-100"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 text-amber-300 shadow-sm">
                <BookOpen className="h-6 w-6" />
              </div>
            )}
            <div>
              <h1 className="font-display text-lg font-extrabold tracking-tight text-emerald-950 sm:text-xl">
                {school.school_name}
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {school.subtitle}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#about" className="hover:text-emerald-700 transition">
              Vision & Pillars
            </a>
            <a href="#routine" className="hover:text-emerald-700 transition">
              Daily Routine
            </a>
            <a href="#events" className="hover:text-emerald-700 transition">
              Special Days
            </a>
            <a href="#portal-features" className="hover:text-emerald-700 transition">
              Digital Portal
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {!authData?.user && (
              <Link
                href="/login?role=staff"
                className="hidden rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Staff Login
              </Link>
            )}
            <Link
              href={portalHref}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 sm:text-sm"
            >
              {portalLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="islamic-pattern relative overflow-hidden text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Al Birr Islamic Educational Excellence
            </div>

            <div className="space-y-2">
              <p className="font-arabic text-2xl text-amber-300 sm:text-3xl">
                وَقُلْ رَّبِّ زِدْنِي عِلْمًا
              </p>
              <p className="text-xs italic text-emerald-100/80">
                &ldquo;My Lord, increase me in knowledge&rdquo; — Surah Taha (20:114)
              </p>
            </div>

            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {school.school_name}
              <span className="mt-1 block text-amber-300 text-2xl sm:text-3xl font-bold">
                {school.tagline}
              </span>
            </h2>

            <p className="max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              Combining the light of the Noble Quran, Sunnah, and strong moral character with
              modern, child-friendly academics. Track daily Quran works with teacher voice notes,
              attendance, hall tickets, results, stars, and fees in one unified portal.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={portalHref}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-emerald-950 shadow-lg transition hover:bg-amber-300"
              >
                <GraduationCap className="h-5 w-5" />
                {portalLabel}
              </Link>
              <a
                href="#portal-features"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Explore School Features
              </a>
            </div>
          </div>

          {/* Right: Live Campus Card + Star Board Preview */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Campus Overview
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-100">
                  Live Portal
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl font-extrabold text-white">{stats.students}</div>
                  <div className="text-xs text-emerald-100/80">Enrolled Students</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl font-extrabold text-amber-300">{stats.teachers}</div>
                  <div className="text-xs text-emerald-100/80">Dedicated Teachers</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl font-extrabold text-white">{stats.classes}</div>
                  <div className="text-xs text-emerald-100/80">Active Classes</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl font-extrabold text-emerald-200">{stats.subjects}</div>
                  <div className="text-xs text-emerald-100/80">Subjects Taught</div>
                </div>
              </div>

              {topStars.length > 0 && (
                <div className="mt-5 border-t border-white/15 pt-4">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Star className="h-4 w-4 fill-amber-300" />
                    Star Board Leaders
                  </div>
                  <div className="space-y-2">
                    {topStars.map((leader, idx) => (
                      <div
                        key={`${leader.first_name}-${idx}`}
                        className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-extrabold text-emerald-950">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-white">{leader.first_name}</span>
                          {leader.class_name && (
                            <span className="text-xs text-emerald-100/75">
                              • {leader.class_name}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                          {leader.total_stars} ★
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Four Pillars */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            The Al Birr Approach
          </span>
          <h3 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Balanced Tarbiyah &amp; Academic Excellence
          </h3>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Rooted in the Samastha / Al Birr educational vision—nurturing confident, faith-grounded
            learners ready for both Deen and Dunya.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BookOpen,
              title: "Quran & Tajweed",
              desc: "Guided Surah memorization, Makharij accuracy, and daily voice-assisted recitation practice.",
              tone: "bg-emerald-50 text-emerald-700",
            },
            {
              icon: Sparkles,
              title: "Islamic Values & Akhlaq",
              desc: "Practical Fiqh, daily Sunnah duas, Wudu & Salah training, and Star Board character rewards.",
              tone: "bg-amber-50 text-amber-700",
            },
            {
              icon: GraduationCap,
              title: "Smart Academics",
              desc: "Activity-based English, Mathematics, Arabic, and Science in joyful, child-friendly classrooms.",
              tone: "bg-sky-50 text-sky-700",
            },
            {
              icon: Users,
              title: "Parent Partnership",
              desc: "Real-time daily works, parent tarbiyah tasks, transparent fee tracking, and attendance alerts.",
              tone: "bg-purple-50 text-purple-700",
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl ${pillar.tone}`}
              >
                <pillar.icon className="h-6 w-6" />
              </div>
              <h4 className="font-display text-lg font-bold text-slate-900">{pillar.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Digital Portal Capabilities */}
      <section id="portal-features" className="bg-emerald-950/5 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Smart School Ecosystem
              </span>
              <h3 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Everything Students, Parents &amp; Teachers Need
              </h3>
            </div>
            <Link
              href={portalHref}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition"
            >
              Sign In to Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Mic,
                title: "Subject Works + Voice Notes",
                desc: "Teachers upload photos, worksheets, PDFs, and live Quran voice recordings directly for each subject.",
              },
              {
                icon: FileCheck2,
                title: "Timetable, Results & Hall Tickets",
                desc: "View exam schedules, published mark sheets, and download auto-generated printable Hall Tickets.",
              },
              {
                icon: Calendar,
                title: "Same-Day Locked Attendance & Holidays",
                desc: "Tamper-safe attendance tracking with instant holiday calendar and monthly attendance percentage.",
              },
              {
                icon: Award,
                title: "Works, Achievements & Focus Notes",
                desc: "Track academic milestones, Hifz progress, co-curricular awards, and teacher focus feedback.",
              },
              {
                icon: Star,
                title: "Star Board & Leaderboard",
                desc: "Motivate students with merit stars for recitation, discipline, cleanliness, and helping peers.",
              },
              {
                icon: CreditCard,
                title: "Transparent Term Fee Records",
                desc: "Parents see exact term fees, payment status, and receipts managed cleanly by the school office.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <feat.icon className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900">{feat.title}</h4>
                  <p className="mt-1 text-sm text-slate-600">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Daily Routine & Special Days */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12">
        {/* Daily Routine */}
        <div id="routine" className="lg:col-span-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Daily Rhythm
              </span>
              <h3 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
                School Daily Routine
              </h3>
            </div>
            <Clock className="h-6 w-6 text-emerald-700" />
          </div>

          <div className="space-y-3">
            {routines.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                Daily routine will appear here once added in the Admin panel.
              </div>
            ) : (
              routines.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <span className="shrink-0 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                    {item.time_slot}
                  </span>
                  <div>
                    <h4 className="font-semibold text-slate-900">{item.title}</h4>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-slate-600">{item.description}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Special Days */}
        <div id="events" className="lg:col-span-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
                Campus Calendar
              </span>
              <h3 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
                Special Days &amp; Events
              </h3>
            </div>
            <Calendar className="h-6 w-6 text-amber-600" />
          </div>

          <div className="space-y-4">
            {specialDays.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                Upcoming special days and Islamic events will appear here.
              </div>
            ) : (
              specialDays.map((ev) => (
                <div
                  key={ev.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {ev.banner_url && (
                    <img
                      src={ev.banner_url}
                      alt={ev.title}
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                        {ev.category}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">
                        {new Date(ev.event_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <h4 className="font-display mt-2 text-base font-bold text-slate-900">
                      {ev.title}
                    </h4>
                    {ev.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {ev.description}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-900/10 bg-emerald-950 text-emerald-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <h4 className="font-display text-lg font-extrabold text-white">
              {school.school_name}
            </h4>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              {school.subtitle}
            </p>
            <p className="mt-3 text-sm text-emerald-200/80">{school.tagline}</p>
          </div>

          <div className="space-y-2 text-sm">
            <h5 className="font-display font-bold text-white">Campus Contact</h5>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <MapPin className="h-4 w-4 text-amber-300" />
              {school.address || "Al Birr Campus"}
            </p>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <Phone className="h-4 w-4 text-amber-300" />
              {school.phone || "+91 90000 00000"}
            </p>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <Mail className="h-4 w-4 text-amber-300" />
              {school.email || "info@swafwathulquran.edu"}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h5 className="font-display font-bold text-white">Quick Portals</h5>
            <div className="flex flex-col gap-2">
              <Link href="/login" className="text-emerald-200 hover:text-amber-300 transition">
                Student &amp; Parent Portal Login
              </Link>
              <Link
                href="/login?role=staff"
                className="text-emerald-200 hover:text-amber-300 transition"
              >
                Teacher / Admin &amp; Super Admin Login
              </Link>
              <a
                href="https://albirrschools.org/"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-200 hover:text-amber-300 transition"
              >
                Al Birr Central Website
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-emerald-300/80">
          © {new Date().getFullYear()} {school.school_name} ({school.subtitle}). All rights reserved.
        </div>
      </footer>
    </div>
  );
}