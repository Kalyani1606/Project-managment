"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Home,
  ClipboardList,
  Star,
  History,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ClipboardCheck,
  Layers,
  Search,
} from "lucide-react";
import { NotificationDrawer } from "@/components/common/NotificationDrawer";
import { AppProvider } from "@/context/AppContext";

function ReviewerLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { notifications, showToast } = useNotification();
  const router = useRouter();

  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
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
    } else if (!loading && user && user.role !== "REVIEWER") {
      router.push("/");
    }
  }, [user, loading, router]);

  // Detect active tab from URL for highlighting
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "notifications") {
        setNotificationDrawerOpen(true);
        setActiveTab("dashboard");
      } else if (tab === "projects" || tab === "history") {
        setActiveTab("evaluate");
      } else {
        setActiveTab(tab || "dashboard");
      }
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF2EC] flex flex-col items-center justify-center text-[#111827]">
        <div className="w-10 h-10 border-3 border-[#FF5F38]/30 border-t-[#FF5F38] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">Loading Reviewer Portal...</p>
      </div>
    );
  }

  if (!user || user.role !== "REVIEWER") return null;

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: Home, href: "/reviewer?tab=dashboard" },
    { key: "evaluate", label: "Evaluate Projects", icon: Star, href: "/reviewer?tab=evaluate" },
    { key: "profile", label: "My Profile", icon: User, href: "/reviewer?tab=profile" },
  ];

  return (
    <div className="min-h-screen bg-[#FAF2EC] text-[#111827] font-sans selection:bg-[#FF5F38] selection:text-white flex">
      {/* LEFT SIDEBAR (Desktop) */}
      <aside className="w-64 bg-[#FAF2EC] border-r border-[#EADBD0] hidden lg:flex flex-col sticky top-0 h-screen overflow-y-auto shrink-0 z-30">
        <div className="p-6">
          <Link href="/reviewer" className="flex flex-col gap-1">
            <span className="text-3xl font-black tracking-tight text-[#111827] leading-none">
              PROJECT<br />HUB<span className="text-[#FF5F38]">.</span>
            </span>
            <span className="text-[10px] sm:text-xs font-extrabold tracking-wider bg-[#FF5F38]/15 text-[#FF5F38] px-3 py-1 rounded-full mt-3 self-start">
              Reviewer Portal
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 mt-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? "bg-[#FF5F38] text-white shadow-md shadow-[#FF5F38]/20"
                    : "text-slate-500 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38]"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400"}`} />
                <span>{item.label}</span>
                {item.key === "notifications" && unreadCount > 0 && (
                  <span className={`ml-auto text-[10px] font-bold rounded-full px-2 py-0.5 min-w-[20px] text-center ${isActive ? "bg-white/20 text-white" : "bg-[#FF5F38]/15 text-[#FF5F38]"}`}>
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 mt-auto">
          <div className="h-px bg-[#EADBD0] mb-4 w-full" />
          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-2xl text-sm font-bold text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
          >
            <LogOut className="w-5 h-5 text-slate-400" /> Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0 bg-[#FAF2EC]">
        
        {/* TOP HEADER */}
        <header className="sticky top-0 z-40 bg-[#FAF2EC]/95 backdrop-blur-md py-4 px-6 md:px-10 flex items-center justify-between border-b border-[#EADBD0]">
          <div className="flex items-center gap-4">
             {/* Mobile Menu Toggle */}
             <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-700 rounded-lg hover:bg-[#EADBD0]/50 transition"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
             <div className="relative">
                <button
                  onClick={() => setNotificationDrawerOpen(!notificationDrawerOpen)}
                  className="relative p-2 rounded-full hover:bg-slate-200/50 text-[#FF5F38] transition cursor-pointer"
                  title="Notifications"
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
                 className="w-10 h-10 rounded-full overflow-hidden border border-[#EADBD0] hover:ring-2 hover:ring-[#FF5F38]/30 transition-all cursor-pointer flex items-center justify-center bg-white shadow-xs"
                 title="Profile Options"
                 aria-label="Profile Options"
               >
                 <img
                   src={user?.reviewerProfile?.profilePicture || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80"}
                   alt="Profile"
                   className="w-full h-full object-cover object-top"
                 />
               </button>

               {profileDropdownOpen && (
                 <div className="absolute right-0 top-12 w-48 bg-white border border-[#EADBD0] rounded-2xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
                   <Link
                     href="/reviewer?tab=profile"
                     onClick={() => {
                       setActiveTab("profile");
                       setProfileDropdownOpen(false);
                     }}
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

        {/* Mobile Nav overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-[#FAF2EC] pt-20 px-6 overflow-y-auto w-full h-screen">
            <button
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-6 right-6 p-2 text-slate-700 rounded-lg bg-white shadow-sm"
              >
                <X className="w-6 h-6" />
            </button>
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 px-4 py-4 rounded-3xl text-base font-bold transition ${
                      isActive ? "bg-[#FF5F38] text-white shadow-md" : "text-slate-600 bg-white shadow-sm"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* MAIN BODY CONTENT */}
        <main className="flex-1 w-full p-4 sm:p-8 relative">
          
          {/* DASHBOARD HERO BANNER (Matches Student & Coordinator Design) */}
          {activeTab === "dashboard" && (
            <div className="relative overflow-hidden bg-gradient-to-br from-[#FFDAC5] to-[#FFECD9] border border-[#FF5F38]/40 rounded-3xl p-8 shadow-md mb-8">
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between">
                <div className="space-y-3 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FF5F38] animate-pulse"></span>
                    <span className="text-[#FF5F38] text-[11px] font-black uppercase tracking-widest">Reviewer Portal</span>
                    <span className="text-slate-400 font-mono text-[11px] ml-1">· Academic Year 2025–2026</span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#FF5F38]/70 uppercase tracking-widest mb-1">Welcome back,</p>
                    <h1 className="text-4xl sm:text-5xl font-black text-[#111827] tracking-tight leading-none">
                      <span className="text-[#FF5F38]">{user?.name ? user.name.split(' ')[0] : 'Reviewer'}!</span>
                    </h1>
                    <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 bg-[#FF5F38]/10 border border-[#FF5F38]/20 rounded-full">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#FF5F38]" />
                      <span className="text-xs font-extrabold text-[#FF5F38]">
                        {user?.reviewerProfile?.designation || "External Project Reviewer"}
                      </span>
                    </div>
                  </div>

                  <p className="text-slate-600 font-medium text-xs sm:text-sm leading-relaxed max-w-lg">
                    "Rigorous, fair evaluation and insightful feedback empower student engineering teams to deliver industry-grade capstone projects."
                  </p>
                </div>

                <div className="hidden md:flex flex-shrink-0 relative mr-8 sm:mr-16">
                  <div className="absolute inset-0 bg-[#FF5F38]/15 blur-3xl rounded-full scale-150" />
                  <span className="text-[100px] sm:text-[120px] filter drop-shadow-2xl relative z-10 animate-[bounce_3s_ease-in-out_infinite]">⚖️</span>
                </div>
              </div>

              {/* Decorative background watermarks */}
              <div className="absolute top-1/2 -translate-y-1/2 right-20 text-[200px] text-[#FF5F38]/8 transform -rotate-12 pointer-events-none select-none">📋</div>
              <div className="absolute bottom-6 left-1/2 w-4 h-4 rounded-full bg-[#FF5F38]/20" />
              <div className="absolute top-6 right-1/3 w-2 h-2 rounded-full bg-[#FF5F38]/40" />
              <div className="absolute top-1/2 left-10 w-20 h-20 rounded-full bg-[#FF5F38]/5 blur-2xl pointer-events-none" />
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Suspense fallback={<div className="min-h-screen bg-[#FAF2EC] flex items-center justify-center text-xs text-slate-500 font-semibold">Loading Reviewer Portal...</div>}>
        <ReviewerLayoutContent>{children}</ReviewerLayoutContent>
      </Suspense>
    </AppProvider>
  );
}
