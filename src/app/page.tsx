"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Award,
  Briefcase,
  Users,
  CheckCircle2,
  Clock,
  Layers,
  BookOpen,
  FileCheck,
  ChevronRight,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Send,
  KeyRound,
  Copy,
  Check,
  X,
  Menu,
  Lock,
  MessageSquare,
  HelpCircle,
  FileText,
  Building2,
  Star
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";

export default function LandingPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useNotification();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Contact Form State
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    role: "Student",
    subject: "",
    message: ""
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    if (showToast) showToast(`Copied ${text} to clipboard!`, "success");
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handle1ClickLogin = (role: "STUDENT" | "MENTOR" | "REVIEWER" | "COORDINATOR", email: string) => {
    setShowDemoModal(false);
    openAuthModal("login", {
      role,
      email,
      password: "Password123"
    });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      if (showToast) showToast("Please fill in your name, email, and message.", "error");
      return;
    }
    setContactSubmitting(true);
    setTimeout(() => {
      setContactSubmitting(false);
      setContactSent(true);
      if (showToast) showToast("Thank you! Your message has been dispatched to the Academic Project Cell.", "success");
      setContactForm({
        name: "",
        email: "",
        role: "Student",
        subject: "",
        message: ""
      });
    }, 800);
  };

  // Demo accounts for fast access in modal
  const demoAccounts = [
    {
      role: "STUDENT" as const,
      roleName: "Student Leader",
      name: "Kalyani",
      email: "24btice186@gcu.edu.in",
      team: "InnovateX Team (6th Sem)",
      icon: GraduationCap,
      color: "text-[#FF5F38] bg-[#FF5F38]/10"
    },
    {
      role: "MENTOR" as const,
      roleName: "Faculty Mentor",
      name: "Prof. Kalyani",
      email: "kalyanivilas990@gcu.edu.in",
      team: "Guiding InnovateX Team & AgriSmart",
      icon: Award,
      color: "text-emerald-700 bg-emerald-50"
    },
    {
      role: "COORDINATOR" as const,
      roleName: "Academic Coordinator / HOD",
      name: "Dr. Marcus Sterling",
      email: "coordinator@college.edu",
      team: "Department Oversight & Allocations",
      icon: ShieldCheck,
      color: "text-indigo-700 bg-indigo-50"
    },
    {
      role: "REVIEWER" as const,
      roleName: "External Reviewer Panel",
      name: "kal",
      email: "455btit@gcu.edu.in",
      team: "Assigned 6th, 7th & 8th Sem Viva Panels",
      icon: Briefcase,
      color: "text-purple-700 bg-purple-50"
    }
  ];

  return (
    <div className="min-h-screen bg-white text-[#111827] font-sans selection:bg-[#FF5F38] selection:text-white flex flex-col justify-between overflow-x-hidden">
      
      {/* ========================================================================= */}
      {/* 1. TOP NAVBAR                                                             */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          
          {/* Logo */}
          <Link href="#home" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#111827] group-hover:bg-[#FF5F38] text-white flex items-center justify-center transition-colors shadow-xs">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl sm:text-2xl font-black tracking-tight text-[#111827] flex items-center">
              Project Hub<span className="text-[#FF5F38] text-2xl font-black leading-none">.</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a
              href="#home"
              className="text-[#FF5F38] font-bold hover:text-[#FF5F38] transition"
            >
              Home
            </a>
            <a
              href="#services"
              className="hover:text-[#FF5F38] transition"
            >
              Services
            </a>
            <a
              href="#about"
              className="hover:text-[#FF5F38] transition"
            >
              About Us
            </a>
            <a
              href="#contact"
              className="hover:text-[#FF5F38] transition"
            >
              Contact Us
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowDemoModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Demo Logins</span>
            </button>

            {user ? (
              <Link
                href={
                  user.role === "COORDINATOR"
                    ? "/coordinator"
                    : user.role === "REVIEWER"
                    ? "/reviewer"
                    : user.role === "TEACHER" || user.role === "HOD"
                    ? "/mentor"
                    : "/student"
                }
                className="bg-[#FF5F38] hover:bg-[#E54D26] text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition shadow-sm flex items-center gap-2"
              >
                <span>Open {user.role.toLowerCase()} Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="bg-[#FF5F38] hover:bg-[#E54D26] text-white px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm tracking-wide transition shadow-sm cursor-pointer flex items-center gap-2"
              >
                <span>Get Started</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-100 px-4 py-4 space-y-3">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block font-bold text-sm text-[#FF5F38] py-1"
            >
              Home
            </a>
            <a
              href="#services"
              onClick={() => setMobileMenuOpen(false)}
              className="block font-semibold text-sm text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Services
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block font-semibold text-sm text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              About Us
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block font-semibold text-sm text-slate-700 py-1 hover:text-[#FF5F38]"
            >
              Contact Us
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowDemoModal(true);
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 text-center flex items-center justify-center gap-2"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#FF5F38]" />
                <span>Demo Accounts</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal("login");
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[#FF5F38] text-center"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. HERO SECTION (#home) - DIRECTLY INSPIRED BY THE REFERENCE DESIGN       */}
      {/* ========================================================================= */}
      <section id="home" className="relative pt-8 sm:pt-14 pb-16 lg:pb-24 overflow-hidden bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            {/* Left Column: Bold Stylized Headline & Actions */}
            <div className="lg:col-span-6 space-y-6">
              
              {/* Reference Typography Headline */}
              <div className="space-y-1 font-sans">
                <h1 className="text-[#FF5F38] font-black tracking-wider text-4xl sm:text-5xl lg:text-6xl uppercase leading-[1.08] select-none">
                  DISCOVER KNOWLEDGE
                </h1>
                <h2 className="text-[#111827] font-black tracking-tight text-4xl sm:text-5xl lg:text-6xl uppercase leading-[1.08] select-none">
                  SHAPE THE
                </h2>
                <h2 className="text-[#0284C7] font-black tracking-tight text-4xl sm:text-5xl lg:text-6xl uppercase leading-[1.08] select-none">
                  FUTURE
                </h2>
              </div>

              {/* Subtitle Paragraph matching reference context */}
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-lg font-normal">
                We believe in the transformative power of engineering education and the impact it can have on individuals and society as a whole. Project Hub unites students, mentors, coordinators, and reviewers into one seamless academic platform.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="bg-[#FF5F38] hover:bg-[#E54D26] text-white text-sm sm:text-base font-bold px-7 py-3.5 rounded-xl shadow-lg shadow-[#FF5F38]/25 transition transform hover:-translate-y-0.5 flex items-center gap-2.5 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#services"
                  className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm sm:text-base font-bold px-6 py-3.5 rounded-xl shadow-xs transition flex items-center gap-2"
                >
                  <span>Explore Portals</span>
                </a>
              </div>

              {/* Bottom Collaboration Avatar Badges (matching reference bottom-left element) */}
              <div className="pt-4 flex items-center gap-4 border-t border-slate-100">
                <div className="shrink-0 overflow-hidden rounded-xl border border-slate-200/80 shadow-xs">
                  <img
                    src="/avatar_student_hex.jpg"
                    alt="Student Collaboration"
                    className="h-10 w-auto object-contain"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#111827]">Active Capstone Community</div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    1,200+ Students • 4 Dedicated Portals • Real-time Sync
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: Signature Framed Students Visual (with S-curve framing) */}
            <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
              
              {/* Outer Card with Rounded Corners matching the reference */}
              <div className="relative w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-100 bg-white group">
                <img
                  src="/hero_students_cropped.jpg"
                  alt="University Students Collaborating on Academic Projects"
                  className="w-full h-auto object-cover transform group-hover:scale-[1.02] transition duration-500"
                />

                {/* Floating Micro-Badge 1: 4 Connected Portals */}
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#111827]">4 Dedicated Portals</div>
                    <div className="text-[9px] text-slate-500">Student • Mentor • Reviewer • HOD</div>
                  </div>
                </div>

                {/* Floating Micro-Badge 2: NAAC / NBA Continuous Evaluation */}
                <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#111827]">NAAC A+ Aligned</div>
                    <div className="text-[9px] text-slate-500">100% Paperless Continuous Internal Evaluation</div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. SERVICES SECTION (#services) - 4 SPECIALIZED PORTALS                   */}
      {/* ========================================================================= */}
      <section id="services" className="py-16 lg:py-24 bg-slate-50/70 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Services &amp; Platform Portals</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
              One Unified Hub, Four Specialized Portals
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Every role in the academic capstone journey is empowered with purpose-built tools, eliminating paper friction and ensuring transparency.
            </p>
          </div>

          {/* 4 Portal Service Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1: Student Portal */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-[#FF5F38]/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-[#111827] mb-2">Student Portal</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Form teams with peers, submit project titles, upload 5 base research papers, maintain project diary entries, and resolve doubts with an AI assistant.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Team creation (2-4 members)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Mentor supervision request</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Topic &amp; base paper defense</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Student doubt resolution bot</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/student"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-[#FF5F38] text-white text-xs font-bold text-center transition flex items-center justify-center gap-2"
              >
                <span>Enter Student Portal</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Card 2: Faculty / Mentor Portal */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-emerald-500/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-[#111827] mb-2">Faculty Mentor Portal</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Supervise engineering teams, log weekly project guidance diary entries, track stage milestones, edit team rosters, and assign student tasks.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Digital guidance diary logs</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>5-Step stage progress slider</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Team roster &amp; member editor</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Student query advisory</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/mentor"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-emerald-600 text-white text-xs font-bold text-center transition flex items-center justify-center gap-2"
              >
                <span>Enter Mentor Portal</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Card 3: Academic Coordinator Portal */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-indigo-500/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-[#111827] mb-2">Coordinator Portal</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Full departmental project administration, conflict-free mentor and reviewer allocations, registration locking, and grade exports.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Reviewer panel allocation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Conflict-of-interest check</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Departmental analytics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Excel / CSV marks consolidation</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/coordinator"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-indigo-600 text-white text-xs font-bold text-center transition flex items-center justify-center gap-2"
              >
                <span>Enter Coordinator Portal</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Card 4: External Reviewer Portal */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-purple-500/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-[#111827] mb-2">Reviewer Portal</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Conduct 6th, 7th &amp; 8th Semester Phase 1 &amp; Phase 2 viva reviews, grade individual students via rubrics, and download official review sheets.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium mb-6">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>6th, 7th &amp; 8th Sem viva boxes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Review 1 &amp; 2 independent rubrics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Individual student mark grading</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Official review sheet export</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/reviewer"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-purple-600 text-white text-xs font-bold text-center transition flex items-center justify-center gap-2"
              >
                <span>Enter Reviewer Portal</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. ABOUT US SECTION (#about) - COMPREHENSIVE PLATFORM INFO                */}
      {/* ========================================================================= */}
      <section id="about" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0284C7]/10 text-[#0284C7] text-xs font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5" />
                <span>About Project Hub</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight leading-tight">
                Empowering Academic Engineering Through Digital Innovation
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Project Hub was engineered from the ground up to solve the most painful administrative bottlenecks in higher education capstone management: manual paper diaries, lost evaluation rubrics, delayed submissions, and guide allocation conflicts.
              </p>

              {/* 3 Core Pillars */}
              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#111827]">Strict Conflict of Interest Prevention</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Our system enforces that no faculty mentor can ever be assigned to review or evaluate their own team, preserving absolute academic integrity.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#111827]">100% Paperless NAAC / NBA Compliance</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Continuous Internal Evaluation (CIE) records, diary entries, and evaluation rubrics are preserved with immutable audit trails.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#111827]">Real-Time Cross-Portal Data Sync</h4>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Updates made by a mentor in the Faculty Portal automatically reflect across open student, coordinator, and reviewer screens instantly.
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Right: Academic 3-Semester Pipeline Infographic */}
            <div className="lg:col-span-6 bg-slate-50 border border-slate-200/80 rounded-3xl p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FF5F38]">Academic Pipeline</span>
                <h3 className="text-xl sm:text-2xl font-black text-[#111827] mt-1">
                  The 3-Semester Capstone Lifecycle
                </h3>
              </div>

              {/* Steps */}
              <div className="space-y-4">
                
                {/* 6th Sem */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-[10px] font-bold uppercase tracking-wider">
                      Phase 1 • 6th Semester
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">Mini Project</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#111827]">Team Formation &amp; Literature Survey</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Students form squads of 2-4 peers, upload 5 research papers, define the problem statement, and defend their feasibility review.
                  </p>
                </div>

                {/* 7th Sem */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                      Phase 2 • 7th Semester
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">Mid-Term</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#111827]">Architecture Design &amp; Prototype Viva</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Faculty mentors review progress milestones, architecture validation, module implementation, and Phase 1 &amp; 2 viva evaluations.
                  </p>
                </div>

                {/* 8th Sem */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
                      Phase 3 • 8th Semester
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">Final Capstone</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#111827]">Final Demonstration &amp; Rubric Grading</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    External reviewer panel evaluates individual student viva, generates official score sheets, and certifies project completion.
                  </p>
                </div>

              </div>

              {/* Bottom Metrics Pill */}
              <div className="grid grid-cols-3 gap-3 text-center pt-2">
                <div className="p-3 bg-white rounded-xl border border-slate-100">
                  <div className="text-lg font-black text-[#FF5F38]">100%</div>
                  <div className="text-[10px] font-medium text-slate-500">Digital CIE</div>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-100">
                  <div className="text-lg font-black text-emerald-600">0</div>
                  <div className="text-[10px] font-medium text-slate-500">Guide Conflicts</div>
                </div>
                <div className="p-3 bg-white rounded-xl border border-slate-100">
                  <div className="text-lg font-black text-indigo-600">4</div>
                  <div className="text-[10px] font-medium text-slate-500">Active Roles</div>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. CONTACT US SECTION (#contact)                                          */}
      {/* ========================================================================= */}
      <section id="contact" className="py-16 lg:py-24 bg-slate-50/70 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Contact Information */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-bold uppercase tracking-wider">
                <Mail className="w-3.5 h-3.5" />
                <span>Contact &amp; Support</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
                Academic Project Cell
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Have questions about team registration deadlines, reviewer assignments, or faculty guide allocations? Connect directly with the Academic Coordinator Office.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#FF5F38] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#111827]">Department of Computer Science &amp; Engineering</div>
                    <div className="text-[11px] text-slate-500">Academic Project Cell, Ground Floor, Academic Block</div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#111827]">Email Inquiries</div>
                    <div className="text-[11px] text-slate-500 font-mono">coordinator@college.edu</div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#111827]">Direct Helpline</div>
                    <div className="text-[11px] text-slate-500 font-mono">+91 (080) 2360-0822 (Ext. 412)</div>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm">
              <h3 className="text-xl font-black text-[#111827] mb-1">
                Send an Inquiry to Project Coordinator
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Fill in the details below to dispatch an inquiry to the department project committee.
              </p>

              {contactSent ? (
                <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6 stroke-[3]" />
                  </div>
                  <h4 className="text-base font-black text-emerald-900">Message Dispatched Successfully!</h4>
                  <p className="text-xs text-emerald-700 max-w-md mx-auto">
                    The Academic Project Cell has received your inquiry. A response will be directed to your college email shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="mt-2 px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name</label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="e.g. Kalyani Vilas"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#FF5F38]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">College Email Address</label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="e.g. 24btice186@gcu.edu.in"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#FF5F38]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Portal Role</label>
                      <select
                        value={contactForm.role}
                        onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#FF5F38]"
                      >
                        <option value="Student">Student (Team Leader / Member)</option>
                        <option value="Mentor">Faculty Project Mentor</option>
                        <option value="Reviewer">External Reviewer Panel</option>
                        <option value="Other">General Academic Inquiry</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
                      <input
                        type="text"
                        required
                        value={contactForm.subject}
                        onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                        placeholder="e.g. 6th Sem Topic Defense Schedule"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#FF5F38]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Message Details</label>
                    <textarea
                      rows={4}
                      required
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      placeholder="Describe your inquiry or assistance needed..."
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#FF5F38] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="w-full py-3 rounded-xl bg-[#111827] hover:bg-[#FF5F38] text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    {contactSubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        <span>Dispatching Inquiry...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Message to Project Cell</span>
                      </>
                    )}
                  </button>
                </form>
              )}

            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. CLEAN FOOTER                                                           */}
      {/* ========================================================================= */}
      <footer className="py-10 px-4 sm:px-8 border-t border-slate-200 bg-white text-slate-600 text-xs">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-base font-black tracking-tight text-[#111827]">
                  Project Hub<span className="text-[#FF5F38]">.</span>
                </span>
                <span className="text-[11px] text-slate-400 block">
                  Academic Project Management &amp; Evaluation Platform
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-600">
              <a href="#home" className="hover:text-[#FF5F38] transition">Home</a>
              <a href="#services" className="hover:text-[#FF5F38] transition">Services</a>
              <a href="#about" className="hover:text-[#FF5F38] transition">About Us</a>
              <a href="#contact" className="hover:text-[#FF5F38] transition">Contact Us</a>
              <button
                type="button"
                onClick={() => setShowDemoModal(true)}
                className="text-[#FF5F38] hover:underline font-bold cursor-pointer"
              >
                Demo Logins
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-400 text-[11px]">
            <div>
              &copy; {new Date().getFullYear()} Project Hub. All rights reserved. Department of Computer Science &amp; Engineering.
            </div>
            <div className="flex items-center gap-2">
              <span>Universal Demo Password:</span>
              <code className="bg-slate-100 text-[#111827] px-2 py-0.5 rounded font-mono font-bold">Password123</code>
            </div>
          </div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* 7. QUICK DEMO ACCOUNTS MODAL                                              */}
      {/* ========================================================================= */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-5 shadow-2xl animate-in fade-in zoom-in duration-200">
            
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-[#111827]">Demo Credentials for All Portals</h3>
                <p className="text-xs text-slate-500 mt-0.5">Click any role below to launch and log straight into that workspace.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Universal Password Pill */}
            <div className="bg-[#FAF2EC] border border-[#EADBD0] rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <KeyRound className="w-4 h-4 text-[#FF5F38]" />
                <span className="font-semibold text-slate-600">Universal Demo Password:</span>
                <code className="font-mono font-extrabold text-[#111827]">Password123</code>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard("Password123")}
                className="text-xs font-bold text-[#FF5F38] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedText === "Password123" ? "Copied!" : "Copy"}</span>
              </button>
            </div>

            {/* Account List */}
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {demoAccounts.map((acc, idx) => {
                const IconComponent = acc.icon;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#FF5F38] bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${acc.color}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                          {acc.roleName}
                        </div>
                        <div className="text-sm font-extrabold text-[#111827]">{acc.name}</div>
                        <div className="text-xs text-slate-500 font-mono">{acc.email}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{acc.team}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handle1ClickLogin(acc.role, acc.email)}
                      className="px-4 py-2 bg-[#111827] hover:bg-[#FF5F38] text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>1-Click Launch</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 text-center text-xs text-slate-400">
              You can also click <span className="font-bold text-slate-700">&quot;Get Started&quot;</span> in the navbar to log in or register.
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
