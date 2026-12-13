"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  LogOut,
  X,
  Home,
  Shield,
  LayoutDashboard,
  LayoutGrid,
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
  const primaryBottomItems = navItems.slice(0, 4);
  const activeItem = navItems.find((n) => n.id === activeTab);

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

        {/* Desktop Navigation */}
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

      {/* Mobile Top App Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-950 text-amber-300 shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display truncate text-sm font-extrabold text-emerald-950">
                {activeItem?.label || portalTitle}
              </div>
              <div className="truncate text-[11px] font-semibold text-emerald-700">
                {profile.full_name} • {portalBadge}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {profile.role === "super_admin" && (
              <Link
                href={portalBadge.includes("Full") ? "/admin" : "/super-admin"}
                className="rounded-xl bg-amber-100 px-2.5 py-2 text-[11px] font-extrabold text-amber-950"
              >
                {portalBadge.includes("Full") ? "Admin" : "Super"}
              </Link>
            )}
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700"
              title="Home"
            >
              <Home className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-rose-100 bg-rose-50 p-2 text-rose-600"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Scrollable Quick Pill Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 px-3 py-2 bg-slate-50/70">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-emerald-800 text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-amber-400 text-emerald-950" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Mobile Bottom Sheet Launcher ("All Modules") */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 max-h-[82vh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="mx-auto h-1.5 w-12 rounded-full bg-slate-300" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-extrabold text-emerald-950">
                  {portalTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  {hijri ? `${hijri} • ` : ""}
                  {greg}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-full bg-slate-100 p-2 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-emerald-700 bg-emerald-50 text-emerald-950"
                        : "border-slate-200 bg-slate-50/70 text-slate-800"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          active
                            ? "bg-emerald-700 text-amber-300"
                            : "bg-white text-emerald-700 border border-slate-200"
                        }`}
                      >
                        <item.icon className="h-4 w-4" />
                      </div>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold leading-snug">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {profile.role === "super_admin" && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <Link
                  href="/super-admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-950 py-2.5 text-xs font-bold text-amber-300"
                >
                  <Shield className="h-4 w-4" /> Super Admin
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" /> Admin Panel
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md px-1 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] lg:hidden">
        {primaryBottomItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                active ? "text-emerald-800" : "text-slate-500"
              }`}
            >
              <div
                className={`rounded-full px-3 py-1 transition ${
                  active ? "bg-emerald-100 text-emerald-800" : ""
                }`}
              >
                <item.icon className="h-4 w-4" />
              </div>
              <span className="max-w-[64px] truncate">{item.label.split(" ")[0]}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-slate-600"
        >
          <div className="rounded-full px-3 py-1 bg-amber-100 text-amber-900">
            <LayoutGrid className="h-4 w-4" />
          </div>
          <span>All</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72 pb-24 lg:pb-8">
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
        <div className="mx-auto max-w-6xl p-3.5 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
