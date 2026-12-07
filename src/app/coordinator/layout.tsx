"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Home,
  Users,
  UserCheck,
  Megaphone,
  BarChart3,
  TrendingUp,
  FileSpreadsheet,
  BellRing,
  LogOut,
  Bell,
  Menu,
  X,
  Search,
  ShieldCheck,
  ChevronDown,
  MessageSquareQuote,
  ChevronRight,
  User,
} from "lucide-react";
import { NotificationDrawer } from "@/components/common/NotificationDrawer";
import { AppProvider } from "@/context/AppContext";

function CoordinatorLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { notifications, refreshNotifications, showToast } = useNotification();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?tab=login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="student-portal-theme min-h-screen bg-[#FAF2EC] flex flex-col items-center justify-center text-[#111827]">
        <div className="w-10 h-10 border-3 border-[#FF5F38]/30 border-t-[#FF5F38] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">Loading Coordinator Portal...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="student-portal-theme min-h-screen bg-[#FAF2EC] text-[#111827] selection:bg-[#FF5F38] selection:text-white flex">
      {/* LEFT SIDEBAR (Desktop) */}
      <aside className="w-64 xl:w-72 bg-[#FAF2EC] border-r border-[#EADBD0] hidden lg:flex flex-col sticky top-0 h-screen overflow-y-auto shrink-0 z-30">
        <div className="p-6 lg:p-7">
          <Link href="/coordinator" className="flex flex-col gap-1">
            <span className="text-3xl lg:text-4xl font-black tracking-tight text-[#111827] leading-none">
              PROJECT<br />HUB<span className="text-[#FF5F38]">.</span>
            </span>
            <span className="text-xs sm:text-sm font-extrabold tracking-wider bg-[#FF5F38]/15 text-[#FF5F38] px-3.5 py-1.5 rounded-full mt-3 self-start">
              Coordinator Portal
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-2">
          <Link
            href="/coordinator?tab=dashboard"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              pathname === "/coordinator" && (!searchParams.get("tab") || searchParams.get("tab") === "dashboard")
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <Home className={`w-5 h-5 ${pathname === "/coordinator" && (!searchParams.get("tab") || searchParams.get("tab") === "dashboard") ? "text-white" : "text-slate-400"}`} />
            Dashboard
          </Link>

          <Link
            href="/coordinator?tab=reviewers"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              searchParams.get("tab") === "reviewers"
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <UserCheck className={`w-5 h-5 ${searchParams.get("tab") === "reviewers" ? "text-white" : "text-slate-400"}`} />
            Reviewers Panel
          </Link>

          <Link
            href="/coordinator?tab=announcements"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              searchParams.get("tab") === "announcements"
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <Megaphone className={`w-5 h-5 ${searchParams.get("tab") === "announcements" ? "text-white" : "text-slate-400"}`} />
            Announcements
          </Link>

          <Link
            href="/coordinator?tab=queries"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              searchParams.get("tab") === "queries"
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <MessageSquareQuote className={`w-5 h-5 ${searchParams.get("tab") === "queries" ? "text-white" : "text-slate-400"}`} />
            Student Doubts
          </Link>

          <Link
            href="/coordinator?tab=marks"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              searchParams.get("tab") === "marks" || searchParams.get("tab") === "reviews"
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${searchParams.get("tab") === "marks" || searchParams.get("tab") === "reviews" ? "text-white" : "text-slate-400"}`} />
            Final Review & Marks
          </Link>

          <Link
            href="/coordinator?tab=profile"
            className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm lg:text-base font-bold border-2 transition-all ${
              searchParams.get("tab") === "profile"
                ? "bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20"
                : "border-transparent text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
            }`}
          >
            <User className={`w-5 h-5 ${searchParams.get("tab") === "profile" ? "text-white" : "text-slate-400"}`} />
            Coordinator Profile
          </Link>
        </nav>

        <div className="p-6 mt-auto">
          <div className="h-px bg-[#EADBD0] mb-4 w-full" />
          <button
            onClick={logout}
            className="flex items-center gap-3.5 px-4 py-3.5 w-full rounded-2xl text-sm lg:text-base font-bold text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
          >
            <LogOut className="w-5 h-5 text-slate-400" /> Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-h-screen relative overflow-x-hidden min-w-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-40 bg-[#FAF2EC]/95 backdrop-blur-md py-4 px-6 md:px-10 flex items-center justify-between border-b border-[#EADBD0]">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-700 rounded-lg hover:bg-[#EADBD0]/50"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setNotificationDrawerOpen(!notificationDrawerOpen)}
                className="relative p-2 rounded-full hover:bg-slate-200/50 text-[#FF5F38] transition cursor-pointer"
              >
                <Bell className="w-5 h-5 text-[#FF5F38]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#FF5F38] text-white text-[10px] font-mono font-bold leading-none shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>
              <NotificationDrawer
                isOpen={notificationDrawerOpen}
                onClose={() => setNotificationDrawerOpen(false)}
              />
            </div>

            <div className="h-6 w-px bg-[#EADBD0] mx-1" />

            {/* Profile Icon with Dropdown */}
            <div className="relative" ref={profileDropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(prev => !prev)}
                className="w-10 h-10 rounded-full overflow-hidden border border-[#EADBD0] hover:ring-2 hover:ring-[#FF5F38]/30 transition-all cursor-pointer flex items-center justify-center bg-[#0A1628] text-white font-bold text-xs shadow-xs"
                title="Profile Options"
                aria-label="Profile Options"
              >
                {user.name ? user.name.charAt(0).toUpperCase() : "K"}
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 top-12 w-48 bg-white border border-[#EADBD0] rounded-2xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
                  <Link
                    href="/coordinator?tab=profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#111827] hover:bg-[#FAF2EC] hover:text-[#FF5F38] transition cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#FF5F38]" />
                    <span>View Full Profile</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MOBILE MENU OVERLAY */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-[#FAF2EC] pt-20 px-6 overflow-y-auto w-full h-screen">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-700 rounded-lg bg-white shadow-sm"
            >
              <X className="w-6 h-6" />
            </button>
            <nav className="flex flex-col gap-2">
              <Link
                href="/coordinator?tab=dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  pathname === "/coordinator" && (!searchParams.get("tab") || searchParams.get("tab") === "dashboard")
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <Home className="w-5 h-5" /> Dashboard
              </Link>
              <Link
                href="/coordinator?tab=reviewers"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  searchParams.get("tab") === "reviewers"
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <UserCheck className="w-5 h-5" /> Reviewers Panel
              </Link>
              <Link
                href="/coordinator?tab=announcements"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  searchParams.get("tab") === "announcements"
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <Megaphone className="w-5 h-5" /> Announcements
              </Link>
              <Link
                href="/coordinator?tab=queries"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  searchParams.get("tab") === "queries"
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <MessageSquareQuote className="w-5 h-5" /> Student Doubts
              </Link>
              <Link
                href="/coordinator?tab=marks"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  searchParams.get("tab") === "marks" || searchParams.get("tab") === "reviews"
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <BarChart3 className="w-5 h-5" /> Final Review & Marks
              </Link>
              <Link
                href="/coordinator?tab=profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${
                  searchParams.get("tab") === "profile"
                    ? "bg-[#FF5F38] text-white border-black shadow-md"
                    : "border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] active:bg-[#FF5F38] active:text-white active:border-black"
                }`}
              >
                <User className="w-5 h-5" /> Coordinator Profile
              </Link>
            </nav>
          </div>
        )}

        {/* MAIN BODY CONTENT */}
        <main className="flex-1 w-full min-w-0 p-5 sm:p-8 lg:p-10 relative">{children}</main>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Suspense fallback={<div className="student-portal-theme min-h-screen bg-[#FAF2EC] flex items-center justify-center text-sm text-slate-600 font-semibold">Loading Coordinator Portal...</div>}>
        <CoordinatorLayoutContent>{children}</CoordinatorLayoutContent>
      </Suspense>
    </AppProvider>
  );
}
