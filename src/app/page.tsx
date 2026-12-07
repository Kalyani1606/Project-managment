"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Award,
  Briefcase,
  Users,
  FileCheck,
  ClipboardCheck,
  KeyRound,
  Copy,
  X,
  Menu,
  Play,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";

export default function LandingPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useNotification();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    if (showToast) showToast(`Copied ${text} to clipboard!`, "success");
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handle1ClickLogin = (
    role: "STUDENT" | "MENTOR" | "REVIEWER" | "COORDINATOR" | "INTERNSHIP_COORDINATOR",
    email: string
  ) => {
    setShowDemoModal(false);
    openAuthModal("login", {
      role,
      email,
      password: "Password123",
    });
  };

  const portalHref = user
    ? user.role === "INTERNSHIP_COORDINATOR"
      ? "/internship-coordinator"
      : user.role === "COORDINATOR"
      ? "/coordinator"
      : user.role === "REVIEWER"
      ? "/reviewer"
      : user.role === "TEACHER" || user.role === "HOD"
      ? "/mentor"
      : "/student"
    : "/student";

  const demoAccounts = [
    {
      role: "STUDENT" as const,
      roleName: "Student Demo Account",
      name: "Kalyani",
      email: "24btice186@gcu.edu.in",
      team: "Fresh Account — No preloaded teams or projects",
      icon: GraduationCap,
      color: "text-[#FF5F38] bg-[#FF5F38]/10",
    },
    {
      role: "MENTOR" as const,
      roleName: "Faculty Mentor",
      name: "Prof. Kalyani",
      email: "kalyanivilas990@gcu.edu.in",
      team: "Fresh Account — Ready for supervision requests",
      icon: Award,
      color: "text-[#0B2E26] bg-[#0B2E26]/10",
    },
    {
      role: "COORDINATOR" as const,
      roleName: "Academic Coordinator",
      name: "Dr. Marcus Sterling",
      email: "coordinator@college.edu",
      team: "Fresh Account — Clean coordinator portal",
      icon: ShieldCheck,
      color: "text-[#0284C7] bg-sky-50",
    },
    {
      role: "INTERNSHIP_COORDINATOR" as const,
      roleName: "Internship Coordinator",
      name: "Dr. Marcus Sterling",
      email: "coordinator@college.edu",
      team: "Fresh Account — Internship portal access",
      icon: Briefcase,
      color: "text-emerald-700 bg-emerald-50",
    },
    {
      role: "REVIEWER" as const,
      roleName: "External Reviewer",
      name: "kal",
      email: "455btit@gcu.edu.in",
      team: "Fresh Account — Ready for review assignments",
      icon: Briefcase,
      color: "text-amber-700 bg-amber-50",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF2EC] text-[#111827] selection:bg-[#FF5F38] selection:text-white flex flex-col justify-between overflow-x-hidden">
      {/* ========================================================================= */}
      {/* 1. TOP NAVBAR (Taller, Full-Width, Crisp Hierarchy)                       */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-50 bg-[#FAF2EC]/95 backdrop-blur-md border-b border-[#EADBD0]">
        <div className="w-full max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16 h-20 sm:h-24 flex items-center justify-between gap-6">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-[#0B2E26] group-hover:bg-[#FF5F38] text-white flex items-center justify-center transition-colors shadow-sm">
              <GraduationCap className="w-6 h-6 text-emerald-300 group-hover:text-white" />
            </div>
            <span className="text-2xl sm:text-[26px] lg:text-[28px] font-black tracking-tight text-[#111827]">
              Project Hub<span className="text-[#FF5F38]">.</span>
            </span>
          </Link>

          {/* Centered Role / Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 lg:gap-11 text-sm lg:text-base">
            <Link
              href="/"
              className="font-bold text-[#FF5F38] transition"
            >
              Home
            </Link>
            <Link
              href="/student"
              className="font-semibold text-slate-600 hover:text-[#0B2E26] transition cursor-pointer"
            >
              Student
            </Link>
            <Link
              href="/mentor"
              className="font-semibold text-slate-600 hover:text-[#0B2E26] transition cursor-pointer"
            >
              Mentor
            </Link>
            <Link
              href="/reviewer"
              className="font-semibold text-slate-600 hover:text-[#0B2E26] transition cursor-pointer"
            >
              Reviewer
            </Link>
            <Link
              href="/coordinator"
              className="font-semibold text-slate-600 hover:text-[#0B2E26] transition cursor-pointer"
            >
              Coordinator
            </Link>
            <Link
              href="/internship-coordinator"
              className="font-semibold text-slate-600 hover:text-[#0B2E26] transition cursor-pointer whitespace-nowrap"
            >
              Internship Coordinator
            </Link>
          </nav>

          {/* Right Action Pill */}
          <div className="hidden sm:flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDemoModal(true)}
              className="text-sm lg:text-[15px] font-bold text-[#0B2E26] hover:text-[#FF5F38] transition cursor-pointer flex items-center gap-2"
            >
              <KeyRound className="w-4 h-4 text-[#FF5F38]" />
              <span>Demo Logins</span>
            </button>

            {user ? (
              <Link
                href={portalHref}
                className="rounded-full bg-[#FF5F38] hover:bg-[#E54D26] text-white px-7 py-3 text-sm lg:text-[15px] font-bold shadow-[0_10px_24px_rgba(255,95,56,0.28)] transition flex items-center gap-2"
              >
                <span>Open Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="rounded-full bg-[#FF5F38] hover:bg-[#E54D26] text-white px-8 py-3 text-sm lg:text-[15px] font-bold shadow-[0_10px_24px_rgba(255,95,56,0.28)] transition cursor-pointer"
              >
                Sign Up
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2.5 rounded-xl text-[#111827] hover:bg-[#EADBD0]/60 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FAF2EC] border-b border-[#EADBD0] px-6 py-5 space-y-3">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block font-bold text-base text-[#FF5F38] py-1"
            >
              Home
            </Link>
            <Link
              href="/student"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left font-semibold text-base text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Student Portal
            </Link>
            <Link
              href="/mentor"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left font-semibold text-base text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Mentor Portal
            </Link>
            <Link
              href="/reviewer"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left font-semibold text-base text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Reviewer Portal
            </Link>
            <Link
              href="/coordinator"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left font-semibold text-base text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Coordinator Portal
            </Link>
            <Link
              href="/internship-coordinator"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left font-semibold text-base text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Internship Coordinator Portal
            </Link>
            <div className="pt-3 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowDemoModal(true);
                }}
                className="w-full py-3 rounded-full text-sm font-bold text-emerald-300 bg-[#0B2E26] text-center"
              >
                Demo Logins
              </button>
              {user ? (
                <Link
                  href={portalHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 rounded-full text-sm font-bold text-white bg-[#FF5F38] text-center"
                >
                  Open Portal
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("register");
                  }}
                  className="w-full py-3 rounded-full text-sm font-bold text-white bg-[#FF5F38] text-center"
                >
                  Sign Up
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN HERO + 3x3 MOSAIC + 3 SPACIOUS FEATURE CARDS                      */}
      {/* ========================================================================= */}
      <main className="relative flex-1 flex flex-col justify-center py-10 sm:py-12 lg:py-14 overflow-hidden">
        {/* Soft Warm Sand Accent Shape on Far Left */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-0 top-10 w-44 lg:w-56 h-56 lg:h-64 bg-[#F2E3D7] rounded-r-[56px] pointer-events-none"
        />

        <div className="w-full max-w-[1680px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
            {/* Left Column: Prominent Headline, Readable Description & CTAs */}
            <div className="lg:col-span-6 relative pt-2 lg:pl-2">
              {/* Floating Warm Gold Crescent Top-Right */}
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -top-6 right-12 lg:right-16 w-5 h-3 rounded-t-full bg-[#F59E0B] rotate-[35deg]"
              />
              {/* Floating Deep Forest Semicircle Middle-Right */}
              <span
                aria-hidden="true"
                className="hidden sm:block absolute top-[120px] right-10 lg:right-16 w-5 h-3 rounded-t-full bg-[#0B2E26] rotate-[135deg]"
              />
              {/* Floating Coral Orange Dot Lower-Right */}
              <span
                aria-hidden="true"
                className="hidden sm:block absolute bottom-10 right-6 lg:right-12 w-4 h-4 rounded-full bg-[#FF5F38]"
              />

              <h1 className="text-[38px] sm:text-[50px] lg:text-[56px] xl:text-[62px] font-black text-[#111827] leading-[1.12] tracking-tight">
                Manage Capstone
                <br />
                Projects <span className="text-[#FF5F38]">Together!</span>
              </h1>

              <p className="mt-6 text-slate-600 text-base sm:text-[17px] lg:text-[18px] leading-[1.75] max-w-[600px]">
                Unite students, faculty mentors, coordinators, and external
                reviewers in one paperless academic hub—built for 6th, 7th
                &amp; 8th semester project tracking, digital guidance diaries,
                and rubric-based viva evaluations.
              </p>

              {/* CTA Row */}
              <div className="mt-9 flex flex-wrap items-center gap-6">
                {user ? (
                  <Link
                    href={portalHref}
                    className="rounded-full bg-[#FF5F38] hover:bg-[#E54D26] text-white px-9 py-4 text-sm sm:text-base font-bold shadow-[0_12px_28px_rgba(255,95,56,0.3)] transition transform hover:-translate-y-0.5 inline-flex items-center gap-2.5"
                  >
                    <span>Go to Portal</span>
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal("login")}
                    className="rounded-full bg-[#FF5F38] hover:bg-[#E54D26] text-white px-9 py-4 text-sm sm:text-base font-bold shadow-[0_12px_28px_rgba(255,95,56,0.3)] transition transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    Get Started
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowDemoModal(true)}
                  className="group inline-flex items-center gap-3.5 text-sm sm:text-base font-bold text-[#0B2E26] hover:text-[#FF5F38] transition cursor-pointer"
                >
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#0B2E26] group-hover:bg-[#FF5F38] text-emerald-300 group-hover:text-white flex items-center justify-center shadow-[0_10px_24px_rgba(11,46,38,0.25)] transition transform group-hover:scale-105">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>
                  <span>Quick Demo</span>
                </button>
              </div>
            </div>

            {/* Right Column: Larger 3x3 Geometric Bento Mosaic */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-[440px] sm:max-w-[500px] lg:max-w-[520px] xl:max-w-[560px] aspect-square grid grid-cols-3">
                {/* Row 1, Col 1: Circular Student Portrait */}
                <div className="aspect-square p-1.5 flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-md bg-white border border-[#EADBD0]">
                    <img
                      src="/hero_student_3.jpg"
                      alt="Student working on capstone project"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Row 1, Col 2: Coral-Orange Quarter-Rounded Block */}
                <div className="aspect-square">
                  <div className="w-full h-full bg-[#FF5F38] rounded-tl-[65%]" />
                </div>

                {/* Row 1, Col 3: Circular Student Portrait */}
                <div className="aspect-square p-1.5 flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-md bg-white border border-[#EADBD0]">
                    <img
                      src="/hero_student_2.jpg"
                      alt="Engineering student at laptop"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* Row 2, Col 1: Deep Forest Green Quarter-Rounded Block */}
                <div className="aspect-square">
                  <div className="w-full h-full bg-[#0B2E26] rounded-bl-[65%]" />
                </div>

                {/* Row 2, Col 2: Soft Sage-Cream Square with Inset Circle Portrait */}
                <div className="aspect-square bg-[#E5EFEA] flex items-center justify-center p-3.5 sm:p-4">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-md bg-white">
                    <img
                      src="/hero_student_portrait.jpg"
                      alt="Capstone project researcher"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Row 2, Col 3: Academic Sky Blue Quarter-Rounded Block */}
                <div className="aspect-square">
                  <div className="w-full h-full bg-[#0284C7] rounded-tr-[65%]" />
                </div>

                {/* Row 3, Col 1: Circular Student Portrait */}
                <div className="aspect-square p-1.5 flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-md bg-white border border-[#EADBD0]">
                    <img
                      src="/hero_student_1.jpg"
                      alt="Student reviewing base papers"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* Row 3, Col 2: Warm Amber Gold Quarter-Rounded Block */}
                <div className="aspect-square">
                  <div className="w-full h-full bg-[#F59E0B] rounded-bl-[65%]" />
                </div>

                {/* Row 3, Col 3: Circular Student Portrait */}
                <div className="aspect-square p-1.5 flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-md bg-white border border-[#EADBD0]">
                    <img
                      src="/hero_student_4.jpg"
                      alt="Student preparing viva presentation"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================== */}
          {/* BOTTOM FEATURE STRIP: 3 WIDER, SPACIOUS PROJECT HIGHLIGHT CARDS     */}
          {/* =================================================================== */}
          <div className="mt-12 sm:mt-14 lg:mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Feature 1 */}
            <div className="bg-white/85 hover:bg-white border border-[#EADBD0] rounded-3xl p-5 sm:p-6 lg:p-7 shadow-[0_12px_32px_rgba(11,46,38,0.05)] hover:shadow-[0_16px_38px_rgba(11,46,38,0.09)] transition flex items-start gap-5">
              <div className="w-16 h-16 lg:w-[72px] lg:h-[72px] rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center shrink-0">
                <FileCheck className="w-8 h-8 text-[#FF5F38]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-[#111827]">
                  Project Diary &amp; Papers
                </h3>
                <p className="mt-1.5 text-sm lg:text-[15px] text-slate-600 leading-relaxed">
                  Log weekly mentor meetings, 5 base research papers, and
                  semester milestones in one place.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-white/85 hover:bg-white border border-[#EADBD0] rounded-3xl p-5 sm:p-6 lg:p-7 shadow-[0_12px_32px_rgba(11,46,38,0.05)] hover:shadow-[0_16px_38px_rgba(11,46,38,0.09)] transition flex items-start gap-5">
              <div className="w-16 h-16 lg:w-[72px] lg:h-[72px] rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-8 h-8 text-[#0B2E26]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-[#111827]">
                  Viva &amp; Rubric Grading
                </h3>
                <p className="mt-1.5 text-sm lg:text-[15px] text-slate-600 leading-relaxed">
                  Paperless 6th, 7th &amp; 8th semester evaluations with
                  conflict-free reviewer panels.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-white/85 hover:bg-white border border-[#EADBD0] rounded-3xl p-5 sm:p-6 lg:p-7 shadow-[0_12px_32px_rgba(11,46,38,0.05)] hover:shadow-[0_16px_38px_rgba(11,46,38,0.09)] transition flex items-start gap-5">
              <div className="w-16 h-16 lg:w-[72px] lg:h-[72px] rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center shrink-0">
                <Users className="w-8 h-8 text-[#0284C7]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-[#111827]">
                  Team &amp; Mentor Sync
                </h3>
                <p className="mt-1.5 text-sm lg:text-[15px] text-slate-600 leading-relaxed">
                  Build 2–4 member squads, request faculty guides, and sync
                  project progress live.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* 3. QUICK DEMO ACCOUNTS MODAL                                              */}
      {/* ========================================================================= */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FAF2EC] border border-[#EADBD0] rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-[#111827]">
                  Demo Credentials for All Portals
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Click any role below to launch straight into that workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition cursor-pointer border border-[#EADBD0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Universal Password Pill + Open All 4 Portals */}
            <div className="bg-white border border-[#EADBD0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm">
                <KeyRound className="w-4 h-4 text-[#FF5F38]" />
                <span className="font-semibold text-slate-600">
                  Universal Demo Password:
                </span>
                <code className="font-mono font-bold text-[#111827]">
                  Password123
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard("Password123")}
                  className="text-xs font-bold text-[#FF5F38] hover:underline flex items-center gap-1 cursor-pointer ml-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedText === "Password123" ? "Copied!" : "Copy"}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  ["/student", "/mentor", "/reviewer", "/coordinator", "/internship-coordinator"].forEach((path) => {
                    window.open(path, "_blank", "noopener,noreferrer");
                  });
                }}
                className="px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold rounded-full transition shadow-xs cursor-pointer"
              >
                Open All 5 Portals
              </button>
            </div>

            {/* Account List */}
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {demoAccounts.map((acc, idx) => {
                const IconComponent = acc.icon;
                return (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-2xl border border-[#EADBD0] hover:border-[#FF5F38] bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${acc.color}`}
                      >
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                          {acc.roleName}
                        </div>
                        <div className="text-base font-bold text-[#111827]">
                          {acc.name}
                        </div>
                        <div className="text-sm text-slate-500 font-mono">
                          {acc.email}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {acc.team}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handle1ClickLogin(acc.role, acc.email)}
                      className="px-5 py-2.5 bg-[#0B2E26] hover:bg-[#FF5F38] text-white font-bold text-xs sm:text-sm rounded-full transition shadow-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#FF5F38]" />
                      <span>1-Click Launch</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-1 text-center text-sm text-slate-500">
              You can also click{" "}
              <span className="font-bold text-[#111827]">
                &quot;Get Started&quot;
              </span>{" "}
              or{" "}
              <span className="font-bold text-[#111827]">
                &quot;Sign Up&quot;
              </span>{" "}
              in the top bar to log in or register.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
