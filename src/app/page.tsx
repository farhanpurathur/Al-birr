import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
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
  Trophy,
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
  let portalLabel = "Portal Login";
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
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 sm:pb-0">
      {/* Top Announcement & Date Bar */}
      <div className="bg-emerald-950 text-emerald-100 text-[11px] sm:text-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2.5 truncate">
            <span className="font-arabic text-sm text-amber-300">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </span>
            <span className="hidden sm:inline text-emerald-700">|</span>
            <span className="hidden sm:inline text-emerald-200 truncate">
              {hijriDate ? `${hijriDate} • ` : ""}
              {gregDate}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xs:inline text-emerald-200/90">AY {school.academic_year}</span>
            <a
              href="https://albirrschools.org/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-amber-200 transition"
            >
              Al Birr <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {school.logo_url ? (
              <img
                src={school.logo_url}
                alt={school.school_name}
                className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-2xl object-cover ring-2 ring-emerald-100"
              />
            ) : (
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-950 text-amber-300 shadow-sm">
                <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display truncate text-base font-extrabold tracking-tight text-emerald-950 sm:text-xl">
                {school.school_name}
              </h1>
              <p className="truncate text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {school.subtitle}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#about" className="hover:text-emerald-700 transition">
              Vision &amp; Pillars
            </a>
            <a href="#portal-features" className="hover:text-emerald-700 transition">
              Portal Features
            </a>
            <a href="#routine" className="hover:text-emerald-700 transition">
              Daily Routine
            </a>
            <a href="#events" className="hover:text-emerald-700 transition">
              Special Days
            </a>
          </nav>

          <Link
            href={portalHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <span>{portalLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>

        {/* Mobile Section Quick Jump Bar */}
        <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar border-t border-slate-100 px-4 py-2 bg-slate-50/80 text-xs font-bold text-slate-600">
          <a href="#about" className="shrink-0 rounded-full bg-white border border-slate-200 px-3 py-1">
            Vision
          </a>
          <a href="#portal-features" className="shrink-0 rounded-full bg-white border border-slate-200 px-3 py-1">
            Portal
          </a>
          <a href="#routine" className="shrink-0 rounded-full bg-white border border-slate-200 px-3 py-1">
            Daily Routine
          </a>
          <a href="#events" className="shrink-0 rounded-full bg-white border border-slate-200 px-3 py-1">
            Special Days
          </a>
        </div>
      </header>

      {/* Hero Section (Mobile-First Compact & Impactful) */}
      <section className="islamic-pattern relative overflow-hidden text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:py-22">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/10 px-3.5 py-1 text-[11px] sm:text-xs font-semibold text-amber-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Al Birr Islamic Educational Excellence
            </div>

            <div className="space-y-1">
              <p className="font-arabic text-2xl sm:text-3xl text-amber-300">
                وَقُلْ رَّبِّ زِدْنِي عِلْمًا
              </p>
              <p className="text-[11px] sm:text-xs italic text-emerald-100/85">
                &ldquo;My Lord, increase me in knowledge&rdquo; — Surah Taha (20:114)
              </p>
            </div>

            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {school.school_name}
              <span className="mt-1.5 block text-amber-300 text-lg sm:text-3xl font-bold">
                {school.tagline}
              </span>
            </h2>

            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-lg">
              Blending the Noble Quran, Sunnah, and noble character with smart child-friendly
              academics. Access daily voice homework, attendance, hall tickets, exam results, star
              awards, and fees from any phone.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link
                href={portalHref}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-emerald-950 shadow-lg transition hover:bg-amber-300"
              >
                <GraduationCap className="h-5 w-5" />
                {portalLabel}
              </Link>
              <a
                href="#portal-features"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Right: Live Campus Card + Star Board */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 sm:p-6 backdrop-blur-md shadow-2xl">
              <div className="mb-3.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Live Campus Stats
                </span>
                <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100">
                  {hijriDate || gregDate}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-white/10 p-3.5 sm:p-4">
                  <div className="text-2xl font-extrabold text-white">{stats.students}</div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/80">Students</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 sm:p-4">
                  <div className="text-2xl font-extrabold text-amber-300">{stats.teachers}</div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/80">Teachers</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 sm:p-4">
                  <div className="text-2xl font-extrabold text-white">{stats.classes}</div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/80">Classes</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-3.5 sm:p-4">
                  <div className="text-2xl font-extrabold text-emerald-200">{stats.subjects}</div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/80">Subjects</div>
                </div>
              </div>

              {topStars.length > 0 && (
                <div className="mt-4 border-t border-white/15 pt-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Trophy className="h-4 w-4" />
                    Star Board Leaders
                  </div>
                  <div className="space-y-2">
                    {topStars.map((leader, idx) => (
                      <div
                        key={`${leader.first_name}-${idx}`}
                        className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-extrabold text-emerald-950">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-white truncate">
                            {leader.first_name}
                          </span>
                          {leader.class_name && (
                            <span className="text-[11px] text-emerald-100/75 truncate">
                              • {leader.class_name}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-bold text-amber-300">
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

      {/* Four Pillars (Swipeable Carousel on Mobile, 4-Col Grid on Desktop) */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-6 sm:mb-10 sm:text-center">
          <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
            The Al Birr Approach
          </span>
          <h3 className="font-display mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Balanced Tarbiyah &amp; Academics
          </h3>
          <p className="mt-1.5 max-w-2xl sm:mx-auto text-xs sm:text-base text-slate-600">
            Swipe through our core pillars built under the Al Birr educational vision.
          </p>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {[
            {
              icon: BookOpen,
              title: "Quran & Tajweed",
              desc: "Guided Surah memorization, Makharij accuracy, and daily voice-assisted recitation.",
              tone: "bg-emerald-50 text-emerald-700",
            },
            {
              icon: Sparkles,
              title: "Islamic Values & Akhlaq",
              desc: "Practical Fiqh, daily Sunnah duas, Wudu & Salah training, and Star Board rewards.",
              tone: "bg-amber-50 text-amber-700",
            },
            {
              icon: GraduationCap,
              title: "Smart Academics",
              desc: "Activity-based English, Math, Arabic, and Science in joyful classrooms.",
              tone: "bg-sky-50 text-sky-700",
            },
            {
              icon: Users,
              title: "Parent Partnership",
              desc: "Daily works, parent tarbiyah tasks, transparent fees, and instant attendance alerts.",
              tone: "bg-purple-50 text-purple-700",
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="w-[78vw] max-w-[300px] shrink-0 snap-start lg:w-auto lg:max-w-none rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm"
            >
              <div
                className={`mb-3.5 inline-flex h-11 w-11 items-center justify-center rounded-2xl ${pillar.tone}`}
              >
                <pillar.icon className="h-5 w-5" />
              </div>
              <h4 className="font-display text-base sm:text-lg font-bold text-slate-900">
                {pillar.title}
              </h4>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600">
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Portal Features */}
      <section id="portal-features" className="bg-emerald-950/5 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                Mobile-First School App
              </span>
              <h3 className="font-display mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                One Login for Every Role
              </h3>
            </div>
            <Link
              href={portalHref}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition"
            >
              {portalLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Mic,
                title: "Subject Works + Voice Notes",
                desc: "Teachers record Quran/Tajweed voice notes and share images or PDFs per subject.",
              },
              {
                icon: FileCheck2,
                title: "Timetable, Results & Hall Tickets",
                desc: "View exam schedules, published marks, and download auto-generated Hall Tickets.",
              },
              {
                icon: Calendar,
                title: "Locked Attendance & Holidays",
                desc: "Today-only attendance marking for teachers, holiday markers, and monthly stats.",
              },
              {
                icon: Award,
                title: "Achievements & Focus Notes",
                desc: "Track academic highlights, Hifz progress, and teacher focus observations.",
              },
              {
                icon: Star,
                title: "Star Board & Leaderboard",
                desc: "Reward discipline, neatness, and recitation with live class & school rankings.",
              },
              {
                icon: CreditCard,
                title: "Term Fees & Receipts",
                desc: "Parents track billed terms, paid checks, and printable fee receipts clearly.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <feat.icon className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {feat.title}
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Daily Routine & Special Days */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12">
        <div id="routine" className="lg:col-span-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                Daily Rhythm
              </span>
              <h3 className="font-display mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
                School Daily Routine
              </h3>
            </div>
            <Clock className="h-5 w-5 text-emerald-700" />
          </div>

          <div className="space-y-2.5">
            {routines.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                Daily routine will appear here once added.
              </div>
            ) : (
              routines.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm"
                >
                  <span className="w-fit shrink-0 rounded-xl bg-emerald-50 px-3 py-1 text-[11px] sm:text-xs font-bold text-emerald-800">
                    {item.time_slot}
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-slate-600">{item.description}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div id="events" className="lg:col-span-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600">
                Campus Calendar
              </span>
              <h3 className="font-display mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
                Special Days &amp; Events
              </h3>
            </div>
            <Calendar className="h-5 w-5 text-amber-600" />
          </div>

          <div className="space-y-3.5">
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
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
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
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
          <div>
            <h4 className="font-display text-lg font-extrabold text-white">
              {school.school_name}
            </h4>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              {school.subtitle}
            </p>
            <p className="mt-2.5 text-xs sm:text-sm text-emerald-200/80">{school.tagline}</p>
          </div>

          <div className="space-y-2 text-xs sm:text-sm">
            <h5 className="font-display font-bold text-white">Campus Contact</h5>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <MapPin className="h-4 w-4 text-amber-300 shrink-0" />
              {school.address || "Al Birr Campus"}
            </p>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <Phone className="h-4 w-4 text-amber-300 shrink-0" />
              {school.phone || "+91 90000 00000"}
            </p>
            <p className="flex items-center gap-2 text-emerald-200/90">
              <Mail className="h-4 w-4 text-amber-300 shrink-0" />
              {school.email || "info@swafwathulquran.edu"}
            </p>
          </div>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <h5 className="font-display font-bold text-white">School Portal</h5>
            <div className="flex flex-col gap-2">
              <Link href="/login" className="text-emerald-200 hover:text-amber-300 transition">
                Unified Portal Login (Students, Parents, Teachers &amp; Admin)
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
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-emerald-300/80">
          © {new Date().getFullYear()} {school.school_name} ({school.subtitle}).
        </div>
      </footer>

      {/* Mobile Floating Bottom Action Bar */}
      <div className="fixed bottom-3 inset-x-4 z-40 sm:hidden">
        <Link
          href={portalHref}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-5 py-3.5 text-sm font-extrabold text-white shadow-xl ring-2 ring-amber-400/70"
        >
          <GraduationCap className="h-5 w-5 text-amber-300" />
          {portalLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
