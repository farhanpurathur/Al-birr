"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  LogOut,
  Menu,
  X,
  Home,
  Shield,
  LayoutDashboard,
  GraduationCap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getGregorianDateLabel, getHijriDateLabel } from "@/lib/utils";
import type { Profile } from "@/lib/types";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

interface PortalShellProps {
  profile: Profile;
  portalTitle: string;
  portalBadge: string;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

export function PortalShell({
  profile,
  portalTitle,
  portalBadge,
  navItems,
  activeTab,
  onTabChange,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const supabase = createClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const hijri = getHijriDateLabel();
  const greg = getGregorianDateLabel();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-emerald-950 text-emerald-50 border-r border-emerald-900">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-emerald-950 shadow">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-extrabold text-white">
              Swafwathul Quran
            </div>
            <div className="truncate text-[11px] font-semibold text-amber-300">
              {portalBadge}
            </div>
          </div>
        </div>

        {/* User Badge */}
        <div className="mx-4 mt-4 rounded-2xl bg-white/10 p-3.5">
          <div className="flex items-center gap-3">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="h-10 w-10 rounded-full object-cover ring-2 ring-amber-300/60"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-800 text-sm font-bold text-amber-300">
                {profile.full_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-white">{profile.full_name}</div>
              <div className="truncate text-xs text-emerald-200/80">
                {profile.login_id || profile.role.toUpperCase()}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  active
                    ? "bg-amber-400 text-emerald-950 shadow-sm"
                    : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-emerald-950 text-amber-300"
                        : "bg-white/15 text-emerald-100"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Role Cross-Links & Logout */}
        <div className="border-t border-white/10 p-3 space-y-1.5">
          {profile.role === "super_admin" && (
            <>
              <Link
                href="/super-admin"
                className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-white/10 transition"
              >
                <Shield className="h-4 w-4" />
                Super Admin Console
              </Link>
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/10 transition"
              >
                <LayoutDashboard className="h-4 w-4" />
                Teacher / Admin Panel
              </Link>
            </>
          )}
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-white/10 transition"
          >
            <Home className="h-4 w-4" />
            School Home Page
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-emerald-100 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-slate-200 p-2 text-slate-700"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <div className="font-display text-sm font-extrabold text-emerald-950">
              {portalTitle}
            </div>
            <div className="text-[11px] font-semibold text-emerald-700">
              {profile.full_name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {profile.role === "super_admin" && (
            <Link
              href={portalBadge.includes("Super") ? "/admin" : "/super-admin"}
              className="rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900"
            >
              {portalBadge.includes("Super") ? "Admin" : "Super"}
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-slate-200 p-2 text-rose-600"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-emerald-950 text-emerald-50 p-4">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-amber-300" />
                <span className="font-display text-sm font-bold">Swafwathul Quran</span>
              </div>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onTabChange(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? "bg-amber-400 text-emerald-950"
                        : "text-emerald-100 hover:bg-white/10"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="border-t border-white/10 pt-3 space-y-1">
              {profile.role === "super_admin" && (
                <>
                  <Link
                    href="/super-admin"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-amber-300"
                  >
                    Super Admin Console
                  </Link>
                  <Link
                    href="/admin"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-emerald-100"
                  >
                    Admin Panel
                  </Link>
                </>
              )}
              <Link
                href="/"
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-emerald-200"
              >
                Home Page
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72">
        <div className="no-print hidden lg:flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">{portalTitle}</h2>
            <p className="text-xs text-slate-500">
              {hijri ? `${hijri} • ` : ""}
              {greg}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-arabic text-lg text-emerald-800">
              وَقُلْ رَّبِّ زِدْنِي عِلْمًا
            </span>
          </div>
        </div>
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}