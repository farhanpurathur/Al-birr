# Swafwathul Quran — Al Birr Islamic School Portal

A full-stack school & student management portal built with **Next.js (App Router)**, **Tailwind CSS**, **Supabase (Postgres + Auth + RLS)**, and **Cloudinary** media & voice storage.

## Portals & Capabilities

- **Public Home Page (`/`)**: Al Birr–inspired campus overview, Hijri & Gregorian dates, Vision & Pillars, Daily Routine, Special Days, and Star Board top achievers.
- **Unified Login (`/login`)**: Sign in with Admission No / Staff ID (`STD-101`, `TCH-01`, `ADMIN-01`) or Email.
- **Super Admin Console (`/super-admin`)**:
  - Teachers CRUD + `(Teacher, Class, Subject)` assignments
  - Classes CRUD + Class Teacher assignment
  - Subjects & All Students CRUD
  - Cash & Fee Management (Fee terms, bulk class or individual fee assignment, paid/unpaid toggle, receipts, totals)
  - Password Manager (update password of any teacher or student)
  - School Branding & Hall Ticket settings + full access to `/admin`
- **Teacher / Admin Panel (`/admin`)**:
  - Class-Teacher-scoped student creation & editing
  - Daily Attendance with **today-only lock** (past dates are read-only for teachers/admins, enforced in UI and PostgreSQL trigger)
  - Holiday calendar, Exam creation, Time Tables, Published Results, Hall Ticket toggle
  - Subject Daily Works with **Cloudinary Media & Live Browser Voice Recorder**
  - Works & Achievements (*Academic, Quran & Hifz, Achievement, Out of Focus*), Star Board, Special Days, Parents Tasks, Daily Routine
- **Student & Parent Portal (`/portal`)**:
  - Editable guardian/contact profile & photo, Attendance stats, Exam Time Tables, Published Results, **Auto-Generated Printable Hall Ticket**, Daily Works + inline voice note player, Star Board & Leaderboard, Fees & print statement, Special Days, interactive Parents Task checklist, and Daily Routine.

## Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` and fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Run Locally

```bash
npm install
npm run dev
```
