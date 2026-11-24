"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Play,
  UserCheck,
  ArrowUpRight,
  Check,
  GraduationCap,
  Award,
  Briefcase,
  ShieldCheck,
  Copy,
  Users,
  Code2,
  KeyRound,
  ExternalLink,
  BookOpen,
  Sparkles,
  Layers,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Building,
  Send,
  Clock,
  Target,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Activity,
  FileCheck,
  ChevronRight,
  Calendar,
  CheckCircle
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";

export default function SingleHeroLandingPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useNotification();
  const [activeTab, setActiveTab] = useState<"STUDENT" | "MENTOR" | "REVIEWER" | "COORDINATOR">("STUDENT");
  const [activeNav, setActiveNav] = useState<"home" | "services" | "about" | "contact" | "demo">("home");
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  // Inquiry Form State
  const [contactForm, setContactForm] = useState({
    name: "",
    usn: "",
    email: "",
    role: "STUDENT",
    subject: "",
    message: ""
  });
  const [submittingContact, setSubmittingContact] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(text);
    showToast(`Copied ${text} to clipboard!`, "success");
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleLaunch = (role: "STUDENT" | "MENTOR" | "REVIEWER" | "COORDINATOR", email: string) => {
    openAuthModal("login", {
      role,
      email,
      password: "Password123"
    });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      showToast("Please fill in your name, email, and inquiry message.", "error");
      return;
    }
    setSubmittingContact(true);
    setTimeout(() => {
      setSubmittingContact(false);
      setContactSubmitted(true);
      showToast("Inquiry submitted successfully! The Project Coordination Cell will respond shortly.", "success");
      setContactForm({
        name: "",
        usn: "",
        email: "",
        role: "STUDENT",
        subject: "",
        message: ""
      });
      setTimeout(() => setContactSubmitted(false), 5000);
    }, 700);
  };

  const portalAccounts = {
    STUDENT: [
      {
        name: "Kalyani",
        email: "24btice186@gcu.edu.in",
        usn: "24BTCE186",
        dept: "Computer Science & Engineering",
        sem: "6th & 8th Sem",
        team: "InnovateX Team / Neural Vision",
        badge: "Team Lead & Creator"
      },
      {
        name: "Aman Verma",
        email: "aman.verma@engg.college.edu",
        usn: "1MS21CS012",
        dept: "Computer Science & Engineering",
        sem: "6th Sem",
        team: "Neural Vision Squad",
        badge: "Full-Stack Member"
      },
      {
        name: "Priya Patel",
        email: "priya.patel@engg.college.edu",
        usn: "1MS21CS045",
        dept: "Computer Science & Engineering",
        sem: "6th Sem",
        team: "InnovateX / CyberTrust",
        badge: "AI/ML Specialist"
      },
      {
        name: "Rahul Sharma",
        email: "rahul.sharma@engg.college.edu",
        usn: "1MS21CS078",
        dept: "Computer Science & Engineering",
        sem: "6th Sem",
        team: "CyberTrust Protocols",
        badge: "Backend & Systems"
      }
    ],
    MENTOR: [
      {
        name: "Prof. Kalyani",
        email: "kalyanivilas990@gcu.edu.in",
        designation: "Assistant Professor",
        dept: "Computer Science & Engineering",
        expertise: "Software Engineering, Web Tech, Database Systems",
        assignedTeams: "InnovateX Team (Smart Academic Hub)",
        badge: "Active Faculty Mentor"
      },
      {
        name: "Dr. Aris Thorne",
        email: "dr.aris@engg.college.edu",
        designation: "Professor & Head of AI Lab",
        dept: "Computer Science & Engineering",
        expertise: "AI, Deep Learning, Computer Vision",
        assignedTeams: "Neural Vision Squad, Quantum Shield",
        badge: "AI Lab Director"
      },
      {
        name: "Prof. Sunita Menon",
        email: "prof.sunita@engg.college.edu",
        designation: "Associate Professor",
        dept: "Computer Science & Engineering",
        expertise: "Full Stack, Cloud Computing, Microservices",
        assignedTeams: "CodeCrafters Alpha, CyberTrust Protocols",
        badge: "Cloud Mentor"
      },
      {
        name: "Dr. Rajesh Iyer",
        email: "dr.rajesh@engg.college.edu",
        designation: "Professor",
        dept: "Information Science & Engineering",
        expertise: "IoT, Embedded Systems, Edge Computing",
        assignedTeams: "EdgeRobotics Lab",
        badge: "IoT Lead"
      }
    ],
    REVIEWER: [
      {
        name: "kal",
        email: "455btit@gcu.edu.in",
        designation: "External Reviewer",
        dept: "Computer Science & Engineering",
        assignedProjects: "Assigned Projects (6th, 7th & 8th Sem)",
        evaluations: "Rubric Grading, Audit Trail, Marks",
        badge: "External Panel"
      },
      {
        name: "Dr. Nalini Patil",
        email: "reviewer@college.edu",
        designation: "External Reviewer",
        dept: "Computer Science & Engineering",
        assignedProjects: "Assigned Projects (6th, 7th & 8th Sem)",
        evaluations: "Drone Defect, CyberTrust, Quantum Shield",
        badge: "Senior Reviewer"
      },
      {
        name: "Prof. Robert Langford",
        email: "robert.langford@review.college.edu",
        designation: "Senior Reviewer",
        dept: "Information Technology",
        assignedProjects: "Assigned Projects (6th, 7th & 8th Sem)",
        evaluations: "IoT, Cloud, Capstone Evaluation",
        badge: "Industry Evaluator"
      }
    ],
    COORDINATOR: [
      {
        name: "Dr. Marcus Sterling",
        email: "coordinator@college.edu",
        designation: "Head of Department & Project Coordinator",
        dept: "Computer Science & Engineering",
        overview: "Complete Academic Control & All Portal Oversight",
        responsibilities: "Guide Allocations, Reviewer Assignments, Final Marksheets",
        badge: "Academic Admin & HOD"
      }
    ]
  };

  const seededTeams = [
    {
      name: "InnovateX Team",
      sem: "Semester 6",
      creator: "Kalyani (24BTCE186)",
      members: ["Kalyani (Team Lead)", "Priya Patel (1MS21CS045)"],
      mentor: "Prof. Kalyani (CSE)",
      title: "Smart Academic & Project Management Hub",
      domain: "Web Applications & Cloud Platforms",
      tech: ["Next.js", "React", "TypeScript", "SQLite", "Prisma", "TailwindCSS"],
      status: "In Development",
      statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200"
    },
    {
      name: "Neural Vision Squad",
      sem: "Semester 8 & 6",
      creator: "Kalyani / Priya Patel",
      members: ["Kalyani (Team Lead)", "Aman Verma (1MS21CS012)"],
      mentor: "Dr. Aris Thorne (Professor & Head of AI Lab)",
      title: "Autonomous Drone Defect Detection using YOLOv9",
      domain: "Computer Vision & Edge AI",
      tech: ["Python", "YOLOv9", "PyTorch", "OpenCV", "ROS2", "Raspberry Pi"],
      status: "Final Review (Pending Reviewer)",
      statusColor: "bg-amber-50 text-amber-700 border-amber-200"
    },
    {
      name: "CyberTrust Protocols",
      sem: "Semester 8",
      creator: "Rahul Sharma (1MS21CS078)",
      members: ["Rahul Sharma (Lead)", "Priya Patel (1MS21CS045)"],
      mentor: "Prof. Sunita Menon (Associate Professor)",
      title: "Decentralized Verifiable Credentials for Academic Records",
      domain: "Blockchain & Cybersecurity",
      tech: ["Solidity", "Polygon ID", "Next.js", "Ethers.js", "ZKP", "Node.js"],
      status: "In-Progress Draft Evaluation",
      statusColor: "bg-blue-50 text-blue-700 border-blue-200"
    },
    {
      name: "Quantum Shield",
      sem: "Semester 8",
      creator: "Sneha Rao (1MS21CS099)",
      members: ["Sneha Rao (Lead)", "Kiran Kumar (1MS21IS034)"],
      mentor: "Dr. Aris Thorne (Professor & AI Head)",
      title: "Quantum-Safe Hybrid Encryption Suite for Enterprise Healthcare",
      domain: "Post-Quantum Cryptography & Healthcare",
      tech: ["C++20", "Python", "Kyber-1024", "OpenSSL", "Rust", "FastAPI"],
      status: "Completed & Graded Evaluation",
      statusColor: "bg-purple-50 text-purple-700 border-purple-200"
    },
    {
      name: "GridPulse AI",
      sem: "Semester 8",
      creator: "Kalyani (24BTCE186)",
      members: ["Kalyani (Lead)", "Priya Patel (Member)"],
      mentor: "Dr. Marcus Sterling & Faculty",
      title: "Smart Micro-Grid Energy Load Forecasting using Graph Neural Networks",
      domain: "CleanTech & Spatial AI",
      tech: ["PyTorch Geometric", "Python", "InfluxDB", "Grafana", "Docker"],
      status: "Submitted Evaluation (96.4%)",
      statusColor: "bg-teal-50 text-teal-700 border-teal-200"
    },
    {
      name: "CodeCrafters Alpha",
      sem: "Semester 5",
      creator: "Aman Verma (1MS21CS012)",
      members: ["Aman Verma (Lead)", "Rahul Sharma (1MS21CS078)"],
      mentor: "Prof. Sunita Menon",
      title: "MedScan AI: Automated Radiology Triage System",
      domain: "AI / Healthcare",
      tech: ["Python", "PyTorch", "FastAPI", "React", "Docker"],
      status: "Completed",
      statusColor: "bg-slate-100 text-slate-700 border-slate-200"
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAF2EC] text-[#111827] font-sans selection:bg-[#FF5F38] selection:text-white flex flex-col justify-between overflow-x-hidden scroll-smooth">
      
      {/* ========================================================================= */}
      {/* TOP NAVIGATION HEADER WITH 4 MAIN PAGES & LOGIN                           */}
      {/* ========================================================================= */}
      <header className="sticky top-0 w-full bg-[#FAF2EC]/95 backdrop-blur-md z-50 py-3.5 px-4 sm:px-8 border-b border-[#EADBD0]/80 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <span className="text-2xl font-black tracking-tight text-[#111827] flex items-center">
              PROJECT HUB<span className="text-[#FF5F38] text-3xl font-black leading-none">.</span>
            </span>
          </Link>

          {/* 4 Core Pages Navigation (Home, Services, About Us, Contact Us) */}
          <nav className="hidden lg:flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white/70 p-1 rounded-full border border-[#EADBD0]/60 shadow-2xs">
            <a
              href="#home"
              onClick={() => setActiveNav("home")}
              className={`px-4 py-2 rounded-full transition-all flex items-center gap-1.5 ${
                activeNav === "home"
                  ? "bg-[#111827] text-white shadow-xs"
                  : "hover:text-[#FF5F38] hover:bg-white"
              }`}
            >
              <span>Home</span>
            </a>

            <a
              href="#services"
              onClick={() => setActiveNav("services")}
              className={`px-4 py-2 rounded-full transition-all flex items-center gap-1.5 ${
                activeNav === "services"
                  ? "bg-[#111827] text-white shadow-xs"
                  : "hover:text-[#FF5F38] hover:bg-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Services</span>
            </a>

            <a
              href="#about"
              onClick={() => setActiveNav("about")}
              className={`px-4 py-2 rounded-full transition-all flex items-center gap-1.5 ${
                activeNav === "about"
                  ? "bg-[#111827] text-white shadow-xs"
                  : "hover:text-[#FF5F38] hover:bg-white"
              }`}
            >
              <Award className="w-3.5 h-3.5 text-[#0B2E26]" />
              <span>About Us</span>
            </a>

            <a
              href="#contact"
              onClick={() => setActiveNav("contact")}
              className={`px-4 py-2 rounded-full transition-all flex items-center gap-1.5 ${
                activeNav === "contact"
                  ? "bg-[#111827] text-white shadow-xs"
                  : "hover:text-[#FF5F38] hover:bg-white"
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Contact Us</span>
            </a>

            <a
              href="#demo-access"
              onClick={() => setActiveNav("demo")}
              className="bg-[#FF5F38]/10 text-[#FF5F38] hover:bg-[#FF5F38] hover:text-white px-3.5 py-1.5 rounded-full font-bold transition shadow-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Demo Logins</span>
            </a>
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-3 shrink-0">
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
                className="bg-[#111827] hover:bg-black text-white px-5 py-2.5 rounded-full font-bold text-xs tracking-wide transition shadow-sm flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4 text-[#FF5F38]" />
                <span>Open {user.role.toLowerCase()} Portal</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="bg-[#111827] hover:bg-black text-white px-6 py-2.5 rounded-full font-bold text-xs tracking-wide transition shadow-sm cursor-pointer flex items-center gap-2"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#FF5F38]" />
                <span>Login / Sign Up</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Nav Links Row */}
        <div className="flex lg:hidden items-center justify-center gap-2 pt-2.5 text-xs font-bold text-slate-700 overflow-x-auto">
          <a href="#home" className="px-2.5 py-1 rounded-full bg-white/70 hover:text-[#FF5F38]">Home</a>
          <a href="#services" className="px-2.5 py-1 rounded-full bg-white/70 hover:text-[#FF5F38]">Services</a>
          <a href="#about" className="px-2.5 py-1 rounded-full bg-white/70 hover:text-[#FF5F38]">About Us</a>
          <a href="#contact" className="px-2.5 py-1 rounded-full bg-white/70 hover:text-[#FF5F38]">Contact Us</a>
          <a href="#demo-access" className="px-2.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38]">Demo Access</a>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 1. MAIN HERO SECTION                                                      */}
      {/* ========================================================================= */}
      <main id="home" className="py-8 lg:py-14 border-b border-[#EADBD0]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column - Headline & Actions */}
            <div className="lg:col-span-6 space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF5F38] text-white text-xs font-mono font-bold tracking-wider shadow-sm">
                <span>#Academic Capstone Hub</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111827] tracking-tight leading-[1.1]">
                Smart Learning <br />
                Deeper &amp; More <br />
                <span className="text-[#FF5F38]">-Amazing</span>
              </h1>

              {/* Subtitle */}
              <p className="text-slate-600 text-sm sm:text-base font-medium leading-relaxed max-w-lg">
                Unified institutional engineering project platform for student teams, faculty mentors, external reviewers, and academic coordinators. Complete team formation, roadmap milestones, and rubric evaluations.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="#demo-access"
                  className="bg-[#0B2E26] hover:bg-[#07211C] text-white px-7 py-3.5 rounded-full font-bold text-sm flex items-center gap-2.5 shadow-lg shadow-[#0B2E26]/25 transition transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-emerald-400" />
                  <span>View Demo Logins &amp; Teams</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="#services"
                  className="bg-white hover:bg-[#FAF2EC] text-[#111827] border border-[#EADBD0] px-6 py-3.5 rounded-full font-bold text-sm flex items-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <Layers className="w-4 h-4 text-[#FF5F38]" />
                  <span>Explore Services</span>
                </a>
              </div>

              {/* Micro Metrics Strip */}
              <div className="pt-4 grid grid-cols-3 gap-3 border-t border-[#EADBD0]/60 max-w-md">
                <div>
                  <div className="text-xl font-black font-mono text-[#111827]">4</div>
                  <div className="text-[11px] font-bold text-slate-500">Active Portals</div>
                </div>
                <div>
                  <div className="text-xl font-black font-mono text-emerald-700">100%</div>
                  <div className="text-[11px] font-bold text-slate-500">Conflict-Free</div>
                </div>
                <div>
                  <div className="text-xl font-black font-mono text-[#FF5F38]">3 Sem</div>
                  <div className="text-[11px] font-bold text-slate-500">Phased Roadmap</div>
                </div>
              </div>
            </div>

            {/* Right Column - Hero Visual Artwork */}
            <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
              {/* Concentric Dashed Ring Background */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-30">
                <svg className="w-[480px] h-[480px]" viewBox="0 0 500 500" fill="none">
                  <circle cx="250" cy="250" r="160" stroke="#FF5F38" strokeWidth="1.5" strokeDasharray="6 6" />
                  <circle cx="250" cy="250" r="230" stroke="#111827" strokeWidth="1" strokeDasharray="8 8" />
                </svg>
              </div>

              {/* Central Visual Stage */}
              <div className="relative w-full max-w-md lg:max-w-lg aspect-[4/4.5] flex items-center justify-center">
                
                {/* Green & Orange Backdrop Graphic Shapes */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="absolute right-4 top-10 w-60 h-72 bg-[#0B2E26] rounded-3xl transform rotate-[16deg] shadow-lg" />
                  <div className="absolute right-2 bottom-6 w-44 h-56 bg-[#FF5F38] rounded-3xl transform rotate-[28deg] shadow-md" />
                </div>

                {/* Floating Badge 1 (Top Left) */}
                <div className="absolute top-4 left-0 z-20 bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-amber-100/80 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-white flex items-center justify-center shadow-sm">
                    <Check className="w-5 h-5 stroke-[3]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">4 Active Portals</div>
                    <div className="text-[10px] font-medium text-slate-500">Student • Mentor • Reviewer • HOD</div>
                  </div>
                </div>

                {/* Floating Badge 2 (Top Right) */}
                <div className="absolute top-10 right-2 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl shadow-lg border border-slate-100 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center font-extrabold text-xs">
                    G
                  </div>
                  <span className="text-xs font-bold text-slate-700">NAAC A+ Certified</span>
                </div>

                {/* Small Floating Circles */}
                <div className="absolute top-1 right-1/3 w-3.5 h-3.5 rounded-full bg-[#FF5F38] shadow-md" />

                {/* Main Student Photo Container */}
                <div className="relative z-10 w-[85%] h-[90%] rounded-2xl overflow-hidden shadow-2xl bg-[#EBE3DC]">
                  <img
                    src="/hero_student_portrait.jpg"
                    alt="Student carrying books"
                    className="w-full h-full object-cover object-top filter contrast-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/40 to-transparent" />
                </div>

              </div>
            </div>

          </div>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* 2. SERVICES SECTION (CAPSTONE MANAGEMENT SUITE)                           */}
      {/* ========================================================================= */}
      <section id="services" className="py-16 px-4 sm:px-8 bg-white/90 border-b border-[#EADBD0]">
        <div className="max-w-7xl mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B2E26]/10 text-[#0B2E26] text-xs font-mono font-bold uppercase tracking-wider mb-2">
                <Layers className="w-3.5 h-3.5 text-[#0B2E26]" />
                <span>Our Services</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
                Integrated Capstone Management Suite
              </h2>
              <p className="text-slate-600 text-sm mt-1 max-w-2xl">
                End-to-end digital infrastructure supporting engineering students, faculty mentors, external reviewers, and academic coordinators across all project milestones.
              </p>
            </div>

            <div className="text-xs font-bold text-slate-500 bg-[#FAF2EC] px-4 py-2 rounded-2xl border border-[#EADBD0] shrink-0">
              <span>NAAC &bull; NBA Outcomes-Based Education</span>
            </div>
          </div>

          {/* 6 Core Services Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Service 1 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0B2E26] text-white flex items-center justify-center shadow-sm">
                  <Target className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Phases 1, 2 &amp; 3
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">Capstone Milestone &amp; Roadmap Tracking</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Structured multi-semester milestone pipeline covering 6th Semester (Literature Survey &amp; Problem Statement), 7th Semester (System Architecture &amp; Prototype), and 8th Semester (Final Viva &amp; Thesis Defense).
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Deliverables &amp; Gantt Roadmap</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

            {/* Service 2 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#111827] text-white flex items-center justify-center shadow-sm">
                  <BookOpen className="w-6 h-6 text-[#FF5F38]" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                    Audit Diary
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">Faculty Mentor Project Diary &amp; Audit</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Continuous evaluation audit log capturing bi-weekly progress sign-offs, individual student attendance, technical demonstrations, faculty observations, and actionable next tasks.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Verified Faculty Sign-offs</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

            {/* Service 3 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow-sm">
                  <ShieldCheck className="w-6 h-6 text-emerald-200" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Anti-Conflict Shield
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">External Reviewer Panel &amp; Allocation</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Automated anti-conflict allocation engine guaranteeing that no faculty guide is assigned to evaluate their own team. Rubric-based marksheet scoring with standardized university criteria.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Impartial External Evaluation</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

            {/* Service 4 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center shadow-sm">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                    CIA Grading
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">Marks Evaluation &amp; Grade Finalization Hub</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Consolidated marksheets aggregating Review 1, Review 2, and Final Viva scores (/50 and /100) per student with real-time grade calculations, coordinator review, and print-ready exports.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Automatic Grade Consolidation</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

            {/* Service 5 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0A1628] text-white flex items-center justify-center shadow-sm">
                  <MessageSquare className="w-6 h-6 text-[#FF5F38]" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                    Real-Time Support
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">Student Query Chatbot &amp; Doubt Resolution</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Integrated messaging system allowing student teams to send technical doubts directly to faculty mentors with phone reflection, fast notification alerts, and automated Q&amp;A assistants.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Multi-Portal Communication</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

            {/* Service 6 */}
            <div className="p-6 rounded-3xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/40 hover:bg-[#FAF2EC] transition duration-200 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
                  <FileCheck className="w-6 h-6 text-white" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                    Institutional Broadcast
                  </span>
                </div>
                <h3 className="text-lg font-black text-[#111827]">Notice Board &amp; Viva Circular Hub</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Centralized academic notice broadcasting with priority banners for submission deadlines, rubric changes, reviewer panel schedules, and final external defense timetables.
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Auditable Announcements</span>
                <ChevronRight className="w-4 h-4 text-[#FF5F38]" />
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. ABOUT US SECTION                                                       */}
      {/* ========================================================================= */}
      <section id="about" className="py-16 px-4 sm:px-8 bg-[#FAF2EC] border-b border-[#EADBD0]">
        <div className="max-w-7xl mx-auto">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Column: Mission & Vision */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-mono font-bold uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" />
                <span>About Project Hub</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#111827] tracking-tight leading-tight">
                Empowering Engineering Innovation &amp; Academic Integrity
              </h2>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-medium">
                Project Hub is the unified academic operating platform designed for premier engineering institutions. It modernizes the capstone project lifecycle—eliminating scattered emails and manual paper logbooks with an auditable, cloud-connected workflow adhering to <strong>NAAC A+</strong> and <strong>NBA Outcomes-Based Education (OBE)</strong> guidelines.
              </p>

              {/* 3 Core Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 bg-white rounded-2xl border border-[#EADBD0] shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm mb-2">
                    01
                  </div>
                  <h4 className="font-black text-[#111827] text-sm">Transparency</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Real-time rubric grading, continuous marks visibility, and tamper-proof review entries.
                  </p>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-[#EADBD0] shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-[#FF5F38]/15 text-[#FF5F38] flex items-center justify-center font-bold text-sm mb-2">
                    02
                  </div>
                  <h4 className="font-black text-[#111827] text-sm">Academic Fairness</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Automated conflict-free reviewer segregation ensuring independent evaluation.
                  </p>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-[#EADBD0] shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center font-bold text-sm mb-2">
                    03
                  </div>
                  <h4 className="font-black text-[#111827] text-sm">Mentorship</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Continuous student-faculty engagement via structured project diaries and chat doubt resolution.
                  </p>
                </div>
              </div>

              {/* Departments Served */}
              <div className="pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                  Engineering Departments Supported:
                </span>
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
                  <span className="px-3 py-1 bg-white rounded-full border border-[#EADBD0]">Computer Science &amp; Engineering</span>
                  <span className="px-3 py-1 bg-white rounded-full border border-[#EADBD0]">Information Science &amp; Engineering</span>
                  <span className="px-3 py-1 bg-white rounded-full border border-[#EADBD0]">Artificial Intelligence &amp; Machine Learning</span>
                  <span className="px-3 py-1 bg-white rounded-full border border-[#EADBD0]">Robotics &amp; Automation</span>
                </div>
              </div>
            </div>

            {/* Right Column: Institutional Accreditation Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EADBD0] shadow-md space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">Institutional Governance</span>
                    <h3 className="text-lg font-black text-[#111827]">Academic Project Committee</h3>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#0B2E26] text-white flex items-center justify-center font-black text-sm">
                    GCU
                  </div>
                </div>

                {/* Testimonial Quote */}
                <div className="p-4 bg-[#FAF2EC] rounded-2xl border border-[#EADBD0] text-xs text-slate-700 leading-relaxed italic">
                  &ldquo;Project Hub has transformed how our faculty supervises and assesses final-year engineering projects. The automated conflict-free reviewer allocation and structured project diaries ensure total academic rigor.&rdquo;
                  <div className="not-italic font-bold text-[#111827] mt-3">
                    &mdash; Dr. Marcus Sterling, Head of Department &amp; Project Coordinator
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-2xl font-black font-mono text-[#FF5F38]">45+</div>
                    <div className="text-[11px] font-bold text-slate-500">Active Capstone Teams</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="text-2xl font-black font-mono text-emerald-700">100%</div>
                    <div className="text-[11px] font-bold text-slate-500">Digital Diary Records</div>
                  </div>
                </div>

                {/* Quick Link to Portals */}
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="w-full py-3 bg-[#111827] hover:bg-[#FF5F38] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Access Institutional Portal</span>
                </button>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. CONTACT US SECTION (COORDINATION CELL & INQUIRY FORM)                  */}
      {/* ========================================================================= */}
      <section id="contact" className="py-16 px-4 sm:px-8 bg-white border-b border-[#EADBD0]">
        <div className="max-w-7xl mx-auto">
          
          <div className="mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-mono font-bold uppercase tracking-wider mb-2">
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Us</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
              Academic Project Coordination Cell
            </h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              Have questions regarding team formation, faculty guide requests, reviewer schedules, or rubric evaluations? Reach out directly to the Academic Project Coordination Office.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Office Details */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Location Card */}
              <div className="p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white text-[#FF5F38] border border-[#EADBD0] flex items-center justify-center shrink-0 shadow-2xs">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#111827]">Office Location</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Department of Computer Science &amp; Engineering<br />
                    Academic Block IV, Level 3, Room 302, GCU Campus
                  </p>
                </div>
              </div>

              {/* Email Card */}
              <div className="p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white text-[#0B2E26] border border-[#EADBD0] flex items-center justify-center shrink-0 shadow-2xs">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#111827]">Official Email Contacts</h4>
                  <div className="text-xs text-slate-600 mt-1 space-y-0.5 font-mono">
                    <div>coordinator@college.edu</div>
                    <div>capstone.support@gcu.edu.in</div>
                  </div>
                </div>
              </div>

              {/* Phone Hotline Card */}
              <div className="p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white text-[#FF5F38] border border-[#EADBD0] flex items-center justify-center shrink-0 shadow-2xs">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#111827]">Helpline &amp; Coordination Desk</h4>
                  <div className="text-xs text-slate-600 mt-1 space-y-0.5 font-mono">
                    <div>+91 98450 12345 (Project Cell Desk)</div>
                    <div>+91 98450 67890 (Faculty Guide Coordinator)</div>
                  </div>
                </div>
              </div>

              {/* Timings Card */}
              <div className="p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white text-slate-700 border border-[#EADBD0] flex items-center justify-center shrink-0 shadow-2xs">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#111827]">Office Hours</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Monday to Saturday: 9:00 AM – 5:00 PM IST<br />
                    <span className="text-[11px] text-[#FF5F38] font-bold">Closed on Public &amp; University Holidays</span>
                  </p>
                </div>
              </div>

            </div>

            {/* Right Column: Interactive Helpdesk Inquiry Form */}
            <div className="lg:col-span-7 bg-[#FAF2EC] rounded-3xl p-6 sm:p-8 border border-[#EADBD0] shadow-sm">
              <div className="mb-6 pb-4 border-b border-[#EADBD0]">
                <h3 className="text-xl font-black text-[#111827]">Send an Academic Inquiry</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Fill in your details below and our project coordination team will get back to you within 24 business hours.
                </p>
              </div>

              {contactSubmitted ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2 animate-fadeIn">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="text-base font-black text-emerald-900">Inquiry Sent Successfully!</h4>
                  <p className="text-xs text-emerald-700 max-w-md mx-auto">
                    Thank you. Your message has been logged with the Department Project Coordination Office. You will receive an official update via email.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Your Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Kalyani / Aman Verma"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">USN / Staff ID</label>
                      <input
                        type="text"
                        placeholder="e.g. 24BTCE186 / EMP-104"
                        value={contactForm.usn}
                        onChange={(e) => setContactForm({ ...contactForm, usn: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Institutional Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. student@gcu.edu.in"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Your Role *</label>
                      <select
                        value={contactForm.role}
                        onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-bold text-slate-700 cursor-pointer"
                      >
                        <option value="STUDENT">Student Team Member</option>
                        <option value="MENTOR">Faculty Mentor / Guide</option>
                        <option value="REVIEWER">External Reviewer Panelist</option>
                        <option value="OTHER">Other Academic Staff</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Subject</label>
                    <input
                      type="text"
                      placeholder="e.g. Review 2 rubric clarification / Team member addition"
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Inquiry / Message Details *</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Describe your inquiry or support request in detail..."
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#EADBD0] focus:outline-none focus:border-[#FF5F38] font-medium resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingContact}
                    className="w-full py-3 rounded-xl bg-[#111827] hover:bg-[#FF5F38] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    {submittingContact ? (
                      <span>Sending inquiry...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Academic Inquiry</span>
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
      {/* 5. DEMO CREDENTIALS & 1-CLICK PORTAL ACCESS (LOGIN PAGE INTEGRATION)      */}
      {/* ========================================================================= */}
      <section id="demo-access" className="py-16 px-4 sm:px-8 bg-white/80 border-b border-[#EADBD0]">
        <div className="max-w-7xl mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-mono font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Instant Demo Access</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
                Demo Login Credentials for All Portals
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                Select any portal below and click <strong>&quot;1-Click Launch&quot;</strong> to log straight into that role with seeded capstone records.
              </p>
            </div>

            {/* Universal Password Pill */}
            <div className="bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl p-4 flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-[#0A1628] text-white flex items-center justify-center">
                <KeyRound className="w-5 h-5 text-[#FF5F38]" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Universal Demo Password</div>
                <div className="text-base font-mono font-extrabold text-[#111827] flex items-center gap-2">
                  <span>Password123</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("Password123")}
                    className="text-xs text-[#FF5F38] hover:underline flex items-center gap-1 font-sans font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Portal Selector Tabs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <button
              type="button"
              onClick={() => setActiveTab("STUDENT")}
              className={`p-4 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                activeTab === "STUDENT"
                  ? "bg-[#111827] text-white border-[#111827] shadow-md"
                  : "bg-white hover:bg-[#FAF2EC] text-slate-700 border-[#EADBD0]"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === "STUDENT" ? "bg-white/10 text-[#FF5F38]" : "bg-slate-100 text-slate-600"}`}>
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider">Student Portal</div>
                <div className={`text-[11px] ${activeTab === "STUDENT" ? "text-slate-300" : "text-slate-500"}`}>Teams &amp; Tracker</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("MENTOR")}
              className={`p-4 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                activeTab === "MENTOR"
                  ? "bg-[#111827] text-white border-[#111827] shadow-md"
                  : "bg-white hover:bg-[#FAF2EC] text-slate-700 border-[#EADBD0]"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === "MENTOR" ? "bg-white/10 text-[#FF5F38]" : "bg-slate-100 text-slate-600"}`}>
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider">Mentor Portal</div>
                <div className={`text-[11px] ${activeTab === "MENTOR" ? "text-slate-300" : "text-slate-500"}`}>Faculty Guides</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("REVIEWER")}
              className={`p-4 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                activeTab === "REVIEWER"
                  ? "bg-[#111827] text-white border-[#111827] shadow-md"
                  : "bg-white hover:bg-[#FAF2EC] text-slate-700 border-[#EADBD0]"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === "REVIEWER" ? "bg-white/10 text-[#FF5F38]" : "bg-slate-100 text-slate-600"}`}>
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider">Reviewer Portal</div>
                <div className={`text-[11px] ${activeTab === "REVIEWER" ? "text-slate-300" : "text-slate-500"}`}>Rubric Evaluations</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("COORDINATOR")}
              className={`p-4 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                activeTab === "COORDINATOR"
                  ? "bg-[#111827] text-white border-[#111827] shadow-md"
                  : "bg-white hover:bg-[#FAF2EC] text-slate-700 border-[#EADBD0]"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === "COORDINATOR" ? "bg-white/10 text-[#FF5F38]" : "bg-slate-100 text-slate-600"}`}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider">Coordinator Portal</div>
                <div className={`text-[11px] ${activeTab === "COORDINATOR" ? "text-slate-300" : "text-slate-500"}`}>HOD Administration</div>
              </div>
            </button>
          </div>

          {/* Account Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {portalAccounts[activeTab].map((acc: any, idx: number) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 border border-[#EADBD0] hover:border-[#FF5F38]/50 shadow-sm transition hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FAF2EC] text-[#FF5F38] border border-[#EADBD0]">
                        {acc.badge}
                      </span>
                      <h3 className="text-lg font-black text-[#111827] mt-1.5">{acc.name}</h3>
                      <div className="text-xs text-slate-500 font-medium">
                        {acc.usn ? `USN: ${acc.usn} • ${acc.sem}` : acc.designation || acc.dept}
                      </div>
                    </div>
                  </div>

                  {/* Account Metadata */}
                  <div className="space-y-2 py-3 border-y border-slate-100 my-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Email:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[#111827] font-semibold">{acc.email}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(acc.email)}
                          className="p-1 hover:text-[#FF5F38] text-slate-400 transition cursor-pointer"
                          title="Copy Email"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Password:</span>
                      <span className="font-mono text-[#111827] font-semibold">Password123</span>
                    </div>
                    {acc.team && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Associated Team:</span>
                        <span className="font-semibold text-slate-800 text-right">{acc.team}</span>
                      </div>
                    )}
                    {acc.assignedTeams && (
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-slate-500 font-medium">Guiding:</span>
                        <span className="font-semibold text-slate-800 text-right">{acc.assignedTeams}</span>
                      </div>
                    )}
                    {acc.assignedProjects && (
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-slate-500 font-medium">Review Load:</span>
                        <span className="font-semibold text-slate-800 text-right">{acc.assignedProjects}</span>
                      </div>
                    )}
                    {acc.responsibilities && (
                      <div className="text-[11px] text-slate-600 pt-1 leading-relaxed">
                        {acc.responsibilities}
                      </div>
                    )}
                  </div>
                </div>

                {/* 1-Click Launch Action Button */}
                <button
                  type="button"
                  onClick={() => handleLaunch(activeTab, acc.email)}
                  className="w-full mt-3 py-2.5 px-4 rounded-xl bg-[#111827] hover:bg-[#FF5F38] text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>1-Click Launch &amp; Sign In</span>
                </button>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. SEEDED ENGINEERING TEAMS & CAPSTONE DIRECTORY                          */}
      {/* ========================================================================= */}
      <section id="teams-section" className="py-14 px-4 sm:px-8 bg-[#FAF2EC]">
        <div className="max-w-7xl mx-auto">
          
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B2E26]/10 text-[#0B2E26] text-xs font-bold uppercase tracking-wider mb-2">
              <Users className="w-3.5 h-3.5" />
              <span>Database Seed Records</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
              Seeded Engineering Capstone Teams
            </h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              All project teams below are pre-populated in SQLite with allocated faculty mentors, student roles, and evaluation records for 6th, 7th, and 8th semester reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {seededTeams.map((team, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 border border-[#EADBD0] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {team.sem}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${team.statusColor}`}>
                      {team.status}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-[#111827] mb-1">{team.name}</h3>
                  <p className="text-xs font-bold text-[#FF5F38] mb-3 leading-snug">
                    {team.title}
                  </p>

                  <div className="space-y-2 py-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 font-medium block text-[11px]">Members:</span>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {team.members.map((m, mIdx) => (
                          <span key={mIdx} className="bg-[#FAF2EC] text-slate-700 font-semibold px-2 py-0.5 rounded text-[11px]">
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-1">
                      <span className="text-slate-400 font-medium block text-[11px]">Faculty Mentor:</span>
                      <span className="font-semibold text-slate-800 text-[11px]">{team.mentor}</span>
                    </div>

                    <div className="pt-1">
                      <span className="text-slate-400 font-medium block text-[11px]">Tech Stack:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {team.tech.map((t, tIdx) => (
                          <span key={tIdx} className="bg-slate-100 text-slate-600 font-mono text-[10px] px-1.5 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">{team.domain}</span>
                  <button
                    type="button"
                    onClick={() => handleLaunch("STUDENT", "24btice186@gcu.edu.in")}
                    className="text-[#FF5F38] hover:text-[#111827] font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>View Portal</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. INSTITUTIONAL FOOTER                                                   */}
      {/* ========================================================================= */}
      <footer className="py-8 px-4 border-t border-[#EADBD0] bg-[#FAF2EC] text-xs text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <span className="font-black text-[#111827] text-sm">PROJECT HUB.</span>
            <span>— Academic Project Management &amp; Evaluation Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-600 font-semibold">
            <a href="#home" className="hover:text-[#FF5F38]">Home</a>
            <a href="#services" className="hover:text-[#FF5F38]">Services</a>
            <a href="#about" className="hover:text-[#FF5F38]">About Us</a>
            <a href="#contact" className="hover:text-[#FF5F38]">Contact Us</a>
            <a href="#demo-access" className="hover:text-[#FF5F38]">Demo Logins</a>
          </div>

          <div>
            Universal demo password: <code className="bg-white px-2 py-0.5 rounded font-mono text-[#111827] font-bold border border-[#EADBD0]">Password123</code>
          </div>
        </div>
      </footer>
    </div>
  );
}
