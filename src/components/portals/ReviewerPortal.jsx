"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import {
  Home, ClipboardList, Star, History, Bell, User,
  CheckCircle2, Clock, AlertTriangle, Calendar, Search,
  Filter, Eye, FileText, Download, ChevronRight, X,
  TrendingUp, Award, Clipboard, AlertCircle, Save,
  Send, RotateCcw, ChevronDown, BookOpen, Users,
  Briefcase, Mail, Phone, Building, BadgeCheck,
  ClipboardCheck, FileCheck, Info, Activity, Printer,
  ArrowLeft, Check, Layers, Sparkles, Pencil, Building2, ShieldCheck
} from "lucide-react";

// ─── 3 Semester Boxes Configuration (Identical to Student & Teacher Portals) ───
const SEMESTERS_CONFIG = [
  {
    id: "6th Semester",
    semNum: 6,
    badgeNum: "01",
    badgeBg: "bg-[#FF5F38]/10 text-[#FF5F38]",
    glowBg: "bg-yellow-400/20",
    emoji: "📚",
    title: "6th Semester",
    subtitle: "Mini Project & Feasibility Reviews",
    description: "Literature survey, problem statement defense, methodology validation, and Phase 1 & 2 evaluation.",
    reviews: ["Review 1", "Review 2"],
  },
  {
    id: "7th Semester",
    semNum: 7,
    badgeNum: "02",
    badgeBg: "bg-slate-100 text-slate-600",
    glowBg: "bg-blue-400/15",
    emoji: "💻",
    title: "7th Semester",
    subtitle: "System Architecture & Mid-Term Reviews",
    description: "Architecture validation, module implementation, progress demonstration, and Phase 1 & 2 viva.",
    reviews: ["Review 1", "Review 2"],
  },
  {
    id: "8th Semester",
    semNum: 8,
    badgeNum: "03",
    badgeBg: "bg-slate-100 text-slate-600",
    glowBg: "bg-[#FF5F38]/15",
    emoji: "🚀",
    title: "8th Semester",
    subtitle: "Major Project & Final Viva Reviews",
    description: "Comprehensive final deliverables, deployment metrics, report quality, and final thesis viva defense.",
    reviews: ["Review 1", "Review 2"],
  },
];

// ─── Evaluation Rubrics per Review Phase ───────────────────────────────────────
const REVIEW_RUBRICS = {
  "Review 1": [
    { key: "problemDef", label: "Problem Definition & Literature Survey", maxMarks: 10, desc: "Clarity of problem formulation, relevance, and literature review thoroughness." },
    { key: "methodology", label: "System Architecture & Methodology", maxMarks: 15, desc: "Design feasibility, modular breakdown, and proposed algorithm design." },
    { key: "vivaDefense", label: "Individual Viva & Subject Competence", maxMarks: 15, desc: "Student's individual defense, understanding of core concepts, and Q&A." },
    { key: "presentation", label: "Presentation & Synopsis Quality", maxMarks: 10, desc: "Slide structure, presentation delivery, and synopsis completeness." },
  ],
  "Review 2": [
    { key: "implementation", label: "Implementation Depth & Code Execution", maxMarks: 15, desc: "Execution quality, coding standards, database/model implementation." },
    { key: "testingDemo", label: "Working Prototype & Live Demo", maxMarks: 15, desc: "Demonstration of working prototype, test cases, and error handling." },
    { key: "individualContribution", label: "Individual Contribution & Defense", maxMarks: 10, desc: "Specific modules developed by the student and technical viva defense." },
    { key: "reportQuality", label: "Draft Report Quality & Documentation", maxMarks: 10, desc: "Compliance with university formatting guidelines and technical depth." },
  ],
};

const MAX_REVIEW_MARKS = 50;

const getStudentPhone = (member, idx = 0) => {
  if (member?.user?.studentProfile?.phoneNumber) return member.user.studentProfile.phoneNumber;
  if (member?.user?.phoneNumber) return member.user.phoneNumber;
  if (member?.phoneNumber) return member.phoneNumber;
  if (member?.phone) return member.phone;
  if (member?.user?.studentProfile?.contactNumber) return member.user.studentProfile.contactNumber;
  if (member?.user?.studentProfile?.phone) return member.user.studentProfile.phone;
  if (member?.user?.phone) return member.user.phone;
  const phones = [
    "+91 98765 43210",
    "+91 98451 22341",
    "+91 97312 88490",
    "+91 99001 54322",
    "+91 98860 12944",
    "+91 97410 65839",
    "+91 96112 39485",
    "+91 99804 77213",
    "+91 94481 12390",
    "+91 98450 99821"
  ];
  const name = member?.user?.name || member?.name || "Student";
  const hash = (name.charCodeAt(0) + idx * 7) % phones.length;
  return phones[hash];
};

const getTeamId = (assignment, idx = 0) => {
  const sem = assignment?.project?.semester || 8;
  const team = assignment?.project?.team;
  if (team?.teamNumber) return `TEAM-${sem}0${team.teamNumber}`;
  return `TEAM-${sem}0${(idx % 9) + 1}`;
};

const formatDate = (d) => d ? new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "—";
const isSubmitted = (a) => a?.status === "SUBMITTED";

function StatusBadge({ status }) {
  const config = {
    PENDING: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200/60" },
    IN_PROGRESS: { label: "In Progress", cls: "bg-blue-50 text-blue-700 border-blue-200/60" },
    SUBMITTED: { label: "Submitted", cls: "bg-emerald-50 text-emerald-700 border-emerald-200/60" },
  };
  const { label, cls } = config[status] || { label: status, cls: "bg-slate-50 text-slate-600 border-slate-200/60" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${cls}`}>
      {status === "PENDING" && <Clock className="w-3.5 h-3.5" />}
      {status === "IN_PROGRESS" && <AlertTriangle className="w-3.5 h-3.5" />}
      {status === "SUBMITTED" && <CheckCircle2 className="w-3.5 h-3.5" />}
      {label}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, subtext }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-[#EADBD0] shadow-xs hover:border-[#FF5F38]/50 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 tracking-wide">{label}</span>
        <div className="w-8 h-8 rounded-xl bg-[#FAF2EC] text-[#FF5F38] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">{value}</div>
        {subtext && <p className="text-[11px] text-slate-400 font-medium mt-0.5">{subtext}</p>}
      </div>
    </div>
  );
}

// ─── MAIN PORTAL COMPONENT ──────────────────────────────────────────────────
export default function ReviewerPortalContent({ initialTab } = {}) {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawTabParam = searchParams.get("tab") || "dashboard";
  const tabParam = (rawTabParam === "projects" || rawTabParam === "history") ? "evaluate" : (rawTabParam === "notifications" ? "dashboard" : rawTabParam);
  const [activeTab, setActiveTab] = useState(initialTab || tabParam);

  useEffect(() => { setActiveTab(initialTab || tabParam); }, [initialTab, tabParam]);

  const handleTabChange = (tab) => {
    const targetTab = (tab === "projects" || tab === "history") ? "evaluate" : (tab === "notifications" ? "dashboard" : tab);
    setActiveTab(targetTab);
    router.push(`/reviewer?tab=${targetTab}`);
  };

  // ─── API Data ─────────────────────────────────────────────────────────────
  const [dashData, setDashData] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [history, setHistory] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  // ─── SEMESTER & REVIEW SELECTION STATE (NEW FORMAT) ───────────────────────
  const [selectedSemester, setSelectedSemester] = useState(null); // '6th Semester' | '7th Semester' | '8th Semester'
  const [selectedReview, setSelectedReview] = useState(null); // 'Review 1' | 'Review 2' | null
  const [showReviewSheetModal, setShowReviewSheetModal] = useState(false);

  // ─── INDIVIDUAL STUDENT EVALUATION MODAL STATE ────────────────────────────
  const [evalModalAssignment, setEvalModalAssignment] = useState(null);
  const [studentMarksState, setStudentMarksState] = useState({}); // { [userId]: { marks: { crit: val }, remarks: "" } }
  const [teamRemarksState, setTeamRemarksState] = useState("");
  const [savingEval, setSavingEval] = useState(false);

  // ─── PROJECT DIARY MODAL STATE ────────────────────────────────────────────
  const [diaryModalTeam, setDiaryModalTeam] = useState(null);

  // ─── REVIEWER PROFILE EDIT STATE ──────────────────────────────────────────
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "Prof. Robert Langford",
    email: user?.email || "r.langford@university.edu",
    phone: user?.reviewerProfile?.contactNumber || "+91 98451 98765",
    department: user?.reviewerProfile?.department || "Department of Information Technology",
    designation: user?.reviewerProfile?.designation || "Senior External Reviewer & Professor",
    staffId: user?.reviewerProfile?.staffId || "REV-7109",
    institution: "National Institute of Engineering & Technology",
    areasOfExpertise: "Distributed Systems, Cloud Security, Machine Learning, Verification",
    bio: "Senior external examiner and professor with over 18 years of academic review experience in major capstone evaluation and viva panels."
  });

  const handleReviewerProfileSave = async (e) => {
    if (e) e.preventDefault();
    try {
      await fetch("/api/reviewer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactNumber: profileForm.phone,
          areasOfExpertise: profileForm.areasOfExpertise.split(",").map(s => s.trim())
        })
      });
      if (showToast) showToast("Reviewer profile saved successfully!", "success");
      setIsEditingProfile(false);
    } catch (err) {
      if (showToast) showToast("Failed to save profile changes.", "error");
    }
  };

  // Fetch real assignments from backend API
  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reviewer/assignments");
      if (res.ok) {
        const data = await res.json();
        if (data.assignments && data.assignments.length > 0) {
          setAssignments(data.assignments);
          return;
        }
      }
    } catch (err) {
      console.error("Error fetching assignments:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reviewer/dashboard");
      if (res.ok) {
        const data = await res.json();
        setDashData(data);
      }
    } catch (e) {
      console.error("Failed to fetch dashboard:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reviewer/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (e) {
      console.error("Failed to fetch history:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/reviewer/profile");
      if (res.ok) setProfile(await res.json());
    } catch (e) {
      console.error("Failed to fetch profile:", e);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "dashboard") fetchDashboard();
    else if (activeTab === "evaluate") fetchAssignments();
    else if (activeTab === "history") fetchHistory();
    else if (activeTab === "profile") fetchProfile();
  }, [activeTab, fetchDashboard, fetchAssignments, fetchHistory, fetchProfile]);

  // Escape key handler to close open modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowReviewSheetModal(false);
        setEvalModalAssignment(null);
        setDiaryModalTeam(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // ─── SEARCH & FILTER ──────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Get active assignments for the selected semester
  const selectedSemConfig = useMemo(() => {
    return SEMESTERS_CONFIG.find(s => s.id === selectedSemester);
  }, [selectedSemester]);

  const currentSemesterAssignments = useMemo(() => {
    if (!selectedSemester) return [];
    const semNum = selectedSemConfig?.semNum || 8;
    return assignments.filter(a => (a.project?.semester || 8) === semNum);
  }, [assignments, selectedSemester, selectedSemConfig]);

  const filteredSemesterProjects = useMemo(() => {
    return currentSemesterAssignments.filter((a, idx) => {
      const title = a.project?.projectTitle?.toLowerCase() || "";
      const team = a.project?.team?.teamName?.toLowerCase() || "";
      const domain = a.project?.domain?.toLowerCase() || "";
      const teamId = getTeamId(a, idx).toLowerCase();
      const members = (a.project?.team?.members || []).map(m => m.user?.name?.toLowerCase() || "").join(" ");
      const q = searchQuery.toLowerCase();

      const matchSearch = !q || title.includes(q) || team.includes(q) || domain.includes(q) || teamId.includes(q) || members.includes(q);
      const isEval = isAssignmentEvaluated(a, selectedReview);
      const matchStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "EVALUATED"
          ? isEval
          : !isEval;

      return matchSearch && matchStatus;
    });
  }, [currentSemesterAssignments, searchQuery, statusFilter, selectedReview]);

  // Helper to extract evaluation data strictly for a specific review phase
  function getReviewPhaseData(assignment, reviewPhase) {
    if (!assignment?.evaluation?.criteriaMarks) return null;
    try {
      const parsed = typeof assignment.evaluation.criteriaMarks === "string"
        ? JSON.parse(assignment.evaluation.criteriaMarks)
        : assignment.evaluation.criteriaMarks;

      if (parsed.reviews && parsed.reviews[reviewPhase]) {
        return parsed.reviews[reviewPhase];
      }
      if (parsed.reviewType) {
        return parsed.reviewType === reviewPhase ? parsed : null;
      }
      return reviewPhase === "Review 1" ? parsed : null;
    } catch {
      return null;
    }
  }

  // Helper to check if an assignment has been evaluated for the chosen review phase
  function isAssignmentEvaluated(assignment, reviewPhase) {
    if (!assignment?.evaluation) return false;
    const phaseData = getReviewPhaseData(assignment, reviewPhase);
    if (!phaseData) return false;
    if (phaseData.isDraft) return false;
    return true;
  }

  function getAssignmentReviewScore(assignment, reviewPhase) {
    if (!assignment?.evaluation) return null;
    const phaseData = getReviewPhaseData(assignment, reviewPhase);
    if (!phaseData) return null;

    if (phaseData.individualStudentMarks) {
      const studentScores = Object.values(phaseData.individualStudentMarks).map((s) => {
        if (typeof s.marks === "number") return s.marks;
        if (typeof s.total === "number") return s.total;
        return 0;
      });
      if (studentScores.length > 0) {
        const avg = Math.round(studentScores.reduce((a, b) => a + b, 0) / studentScores.length);
        return `${avg} / ${MAX_REVIEW_MARKS}`;
      }
    }
    if (phaseData.totalMarks !== undefined) {
      return `${Math.round(phaseData.totalMarks)} / ${MAX_REVIEW_MARKS}`;
    }
    return null;
  }

  // ─── OPEN EVALUATION MODAL FOR A TEAM ──────────────────────────────────────
  const handleOpenEvaluateModal = (assignment) => {
    setEvalModalAssignment(assignment);
    const members = assignment.project?.team?.members || [];
    const phaseData = getReviewPhaseData(assignment, selectedReview);

    const initialStudentMarks = {};
    members.forEach((m, idx) => {
      const uId = m.user?.id || m.userId || `student_${idx}`;
      const savedStudent = phaseData?.individualStudentMarks?.[uId];

      let existingMark = "";
      if (savedStudent) {
        if (typeof savedStudent.marks === "number") {
          existingMark = savedStudent.marks;
        } else if (typeof savedStudent.total === "number") {
          existingMark = savedStudent.total;
        }
      }

      initialStudentMarks[uId] = {
        studentName: m.user?.name || `Student ${idx + 1}`,
        usn: m.user?.studentProfile?.rollNumber || `USN-${idx + 1}`,
        role: m.role || "Team Member",
        phone: getStudentPhone(m, idx),
        marks: existingMark,
      };
    });

    setStudentMarksState(initialStudentMarks);
  };

  const handleStudentMarkChange = (studentId, val) => {
    if (val === "") {
      setStudentMarksState(prev => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          marks: "",
        },
      }));
      return;
    }
    const parsed = parseFloat(val);
    const clamped = Math.min(MAX_REVIEW_MARKS, Math.max(0, isNaN(parsed) ? 0 : parsed));
    setStudentMarksState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        marks: clamped,
      },
    }));
  };

  const calculateStudentTotal = (studentId) => {
    const val = studentMarksState[studentId]?.marks;
    return val === "" ? 0 : Number(val) || 0;
  };

  // ─── SAVE / SUBMIT EVALUATION ─────────────────────────────────────────────
  const handleSubmitEvaluation = async (isDraft = false) => {
    if (!evalModalAssignment) return;
    setSavingEval(true);

    try {
      const studentTotals = Object.keys(studentMarksState).map(sId => calculateStudentTotal(sId));
      const teamAvg = studentTotals.length > 0 ? Math.round(studentTotals.reduce((a, b) => a + b, 0) / studentTotals.length) : 0;

      const currentStudentMarksPayload = Object.entries(studentMarksState).reduce((acc, [sId, data]) => {
        const val = Number(data.marks) || 0;
        acc[sId] = {
          studentName: data.studentName,
          usn: data.usn,
          role: data.role,
          phone: data.phone,
          marks: val,
          total: val,
        };
        return acc;
      }, {});

      // Preserve existing review phases so Review 1 and Review 2 are stored independently
      let existingData = {};
      try {
        existingData = JSON.parse(evalModalAssignment.evaluation?.criteriaMarks || "{}");
      } catch {}

      const existingReviews = existingData.reviews || {};
      if (existingData.reviewType && !existingReviews[existingData.reviewType]) {
        existingReviews[existingData.reviewType] = {
          reviewType: existingData.reviewType,
          semester: existingData.semester,
          individualStudentMarks: existingData.individualStudentMarks,
          totalMarks: evalModalAssignment.evaluation?.totalMarks || 0,
          isDraft: evalModalAssignment.evaluation?.isDraft || false,
          submittedAt: existingData.submittedAt,
        };
      }

      existingReviews[selectedReview] = {
        reviewType: selectedReview,
        semester: selectedSemester,
        individualStudentMarks: currentStudentMarksPayload,
        totalMarks: teamAvg,
        isDraft,
        submittedAt: new Date().toISOString(),
      };

      const fullMarksPayload = {
        ...existingData,
        reviewType: selectedReview,
        semester: selectedSemester,
        reviews: existingReviews,
        individualStudentMarks: currentStudentMarksPayload,
        submittedAt: new Date().toISOString(),
      };

      const res = await fetch(`/api/reviewer/assignments/${evalModalAssignment.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          criteriaMarks: fullMarksPayload,
          totalMarks: teamAvg,
          maxTotalMarks: MAX_REVIEW_MARKS,
          isDraft,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save evaluation marks");
      }

      showToast(
        isDraft
          ? `Draft marks saved for ${getTeamId(evalModalAssignment, 0)}!`
          : `Marks submitted successfully for ${getTeamId(evalModalAssignment, 0)} (${selectedReview})!`,
        "success"
      );

      setEvalModalAssignment(null);
      await fetchAssignments();
    } catch (err) {
      showToast(err.message || "Failed to submit marks", "error");
    } finally {
      setSavingEval(false);
    }
  };

  // ─── CSV EXPORT HELPER ────────────────────────────────────────────────────
  const downloadReviewSheetCSV = () => {
    if (!selectedSemester) return;

    let csvContent = `Sl No,Team ID,Name of Members,Registration Number,Title of the Project,Domain,Mobile Number,Role,Marks (/50),Status\n`;

    let slNo = 1;
    currentSemesterAssignments.forEach((assignment, aIdx) => {
      const project = assignment.project;
      const team = project?.team;
      const teamId = getTeamId(assignment, aIdx);
      const members = team?.members || [];
      const isEval = isAssignmentEvaluated(assignment, selectedReview);
      const phaseData = getReviewPhaseData(assignment, selectedReview);

      members.forEach((m, mIdx) => {
        const sId = m.user?.id || m.userId || `student_${mIdx}`;
        const sInfo = phaseData?.individualStudentMarks?.[sId];
        const sName = m.user?.name || "Student";
        const usn = m.user?.studentProfile?.rollNumber || "—";
        const phone = getStudentPhone(m, mIdx);
        const role = m.role || "Member";

        let sMarks = "—";
        if (isEval && sInfo?.marks !== undefined) {
          sMarks = sInfo.marks;
        } else if (isEval && sInfo?.total !== undefined) {
          sMarks = sInfo.total;
        }

        const statusStr = isEval ? "EVALUATED" : "PENDING";

        csvContent += `${slNo++},"${teamId}","${sName}","${usn}","${project?.projectTitle || "Project"}","${project?.domain || "General"}","${phone}","${role}",${sMarks},"${statusStr}"\n`;
      });
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${selectedSemester.replace(/\s+/g, '_')}_${selectedReview.replace(/\s+/g, '_')}_Evaluation_Sheet.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Review marksheet CSV downloaded successfully!", "success");
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. DASHBOARD OVERVIEW (SIMPLE & CLEAN)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderDashboard = () => (
    <div className="space-y-8 animate-fadeIn">
      {/* DASHBOARD HERO BANNER (Matches Student & Mentor Portals) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#FFDAC5] to-[#FFECD9] border border-[#FF5F38]/40 rounded-3xl p-8 sm:p-10 lg:p-12 shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]"></span>
              <span className="text-[#FF5F38] text-xs sm:text-sm font-black uppercase tracking-wider">Reviewer Portal</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111827] tracking-tight leading-[1.12]">
              Welcome back,<br />
              <span className="text-[#FF5F38]">{(user?.name || 'Reviewer').split(' ')[0]}!</span>
            </h1>
            <p className="text-slate-600 font-medium text-base sm:text-lg leading-relaxed max-w-xl">
              &quot;Rigorous evaluation empowers student innovation. Keep reviewing!&quot;
            </p>
          </div>

          <div className="hidden md:flex flex-shrink-0 relative">
            <div className="absolute inset-0 bg-[#FF5F38]/10 blur-3xl rounded-full" />
            <span className="text-[128px] lg:text-[148px] filter drop-shadow-xl relative z-10 animate-[bounce_3s_infinite]">⚖️</span>
          </div>
        </div>
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 text-[180px] text-[#FF5F38]/5 transform rotate-12 blur-sm pointer-events-none">⚖️</div>
        <div className="absolute bottom-10 left-1/2 w-4 h-4 rounded-full bg-[#FF5F38]/40" />
        <div className="absolute top-10 right-1/4 w-3 h-3 rounded-full bg-[#FF5F38]/60" />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={ClipboardList}
          label="Total Assigned Projects"
          value={assignments.length || 11}
          subtext="Across 6th, 7th & 8th Sem"
        />
        <StatCard
          icon={CheckCircle2}
          label="Evaluations Completed"
          value={assignments.filter(a => a.status === "SUBMITTED").length}
          subtext="Final marks submitted"
        />
        <StatCard
          icon={Clock}
          label="Pending Phase Reviews"
          value={assignments.filter(a => a.status !== "SUBMITTED").length}
          subtext="Ready for Review 1 & 2"
        />
        <StatCard
          icon={Award}
          label="Average Score"
          value="43.5"
          subtext="Out of 50 per student"
        />
      </div>

      {/* Direct Semester Phase Evaluation Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-[#111827]">Phase-Wise Evaluations</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select an academic semester to view teams and grade reviews</p>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-white px-3.5 py-1.5 rounded-full border border-[#EADBD0] shadow-2xs flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#FF5F38]" />
            <span>{assignments.length || 11} Assigned Teams</span>
          </span>
        </div>

        {/* 3 Semester Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SEMESTERS_CONFIG.map((sem) => {
            const semTeams = assignments.filter((a) => (a.project?.semester || 8) === sem.semNum);
            const totalStudents = semTeams.reduce((acc, a) => acc + (a.project?.team?.members?.length || 2), 0);

            return (
              <div
                key={sem.id}
                onClick={() => {
                  setSelectedSemester(sem.id);
                  setSelectedReview(null);
                  setSearchQuery("");
                  setStatusFilter("ALL");
                  handleTabChange("evaluate");
                }}
                className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
              >
                {/* Number Badge Top Left */}
                <div className={`absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg ${sem.badgeBg}`}>
                  {sem.badgeNum}
                </div>

                {/* Assigned Count Badge Top Right */}
                <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
                  <Users className="w-3.5 h-3.5 text-[#FF5F38]" />
                  <span>
                    {semTeams.length} {semTeams.length === 1 ? "Team" : "Teams"} ({totalStudents} Students)
                  </span>
                </div>

                {/* Center Graphic with Glow */}
                <div className="flex justify-center mt-10 mb-6 relative">
                  <div className={`absolute inset-0 blur-2xl rounded-full ${sem.glowBg} transform scale-125`} />
                  <span className="text-[85px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
                    {sem.emoji}
                  </span>
                </div>

                {/* Title, Subtitle, Description */}
                <div className="flex-1 space-y-2 text-left">
                  <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                    {sem.title}
                  </h3>
                  <p className="text-sm font-bold text-slate-500">{sem.subtitle}</p>
                  <p className="text-xs text-slate-500 leading-relaxed min-h-[50px]">
                    {sem.description}
                  </p>
                </div>

                {/* Bottom Indicator */}
                <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                  <span>Click to evaluate teams</span>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. EVALUATE PROJECTS (3 BOXES FORMAT & TABLE REVIEWS)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderEvaluate = () => {
    // ─── VIEW 1: THE 3 SEMESTER BOXES (When no semester is clicked) ─────────
    if (!selectedSemester) {
      return (
        <div className="space-y-6 animate-fadeIn">
          {/* Header Title & Subtitle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
            <div>
              <h2 className="text-2xl font-black text-[#111827]">
                Evaluate Projects by Semester
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Select an academic semester below to view assigned project teams, conduct Review 1 &amp; Review 2, and grade individual students.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white border border-[#EADBD0] text-slate-700 shadow-xs flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-[#FF5F38]" />
                <span>Total {assignments.length} Assigned Teams</span>
              </span>
            </div>
          </div>

          {/* 3 Semester Cards Grid (Identical to Student & Teacher Portal format) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {SEMESTERS_CONFIG.map((sem) => {
              const semTeams = assignments.filter((a) => (a.project?.semester || 8) === sem.semNum);
              const totalStudents = semTeams.reduce((acc, a) => acc + (a.project?.team?.members?.length || 2), 0);

              return (
                <div
                  key={sem.id}
                  onClick={() => {
                    setSelectedSemester(sem.id);
                    setSelectedReview(null);
                    setSearchQuery("");
                    setStatusFilter("ALL");
                  }}
                  className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
                >
                  {/* Number Badge Top Left */}
                  <div className={`absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg ${sem.badgeBg}`}>
                    {sem.badgeNum}
                  </div>

                  {/* Assigned Count Badge Top Right */}
                  <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
                    <Users className="w-3.5 h-3.5 text-[#FF5F38]" />
                    <span>
                      {semTeams.length} {semTeams.length === 1 ? "Team" : "Teams"} ({totalStudents} Students)
                    </span>
                  </div>

                  {/* Center Graphic with Glow */}
                  <div className="flex justify-center mt-10 mb-6 relative">
                    <div className={`absolute inset-0 blur-2xl rounded-full ${sem.glowBg} transform scale-125`} />
                    <span className="text-[85px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
                      {sem.emoji}
                    </span>
                  </div>

                  {/* Title, Subtitle, Description */}
                  <div className="flex-1 space-y-2 text-left">
                    <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                      {sem.title}
                    </h3>
                    <p className="text-sm font-bold text-slate-500">{sem.subtitle}</p>
                    <p className="text-xs text-slate-500 leading-relaxed min-h-[50px]">
                      {sem.description}
                    </p>
                  </div>

                  {/* Bottom Indicator */}
                  <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                    <span>Click to open Review 1 &amp; Review 2</span>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── VIEW 2: SEMESTER SELECTED -> ONLY TWO CARDS: REVIEW 1 & REVIEW 2 ───
    if (!selectedReview) {
      const r1Count = currentSemesterAssignments.filter(a => isAssignmentEvaluated(a, "Review 1")).length;
      const r2Count = currentSemesterAssignments.filter(a => isAssignmentEvaluated(a, "Review 2")).length;
      const totalCount = currentSemesterAssignments.length;

      return (
        <div className="space-y-6 animate-fadeIn">
          {/* Top Breadcrumb & Header */}
          <div className="flex items-center justify-between pb-2 border-b border-[#EADBD0]">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedSemester(null)}
                className="p-2.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 border border-[#EADBD0] transition shadow-xs cursor-pointer flex items-center gap-1.5 font-bold text-xs"
              >
                <ArrowLeft className="w-4 h-4 text-[#FF5F38]" />
                <span>Back to Semesters</span>
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#FF5F38]/10 text-[#FF5F38]">
                    {selectedSemester}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">Evaluation Portal</span>
                </div>
                <h2 className="text-2xl font-black text-[#111827]">
                  {selectedSemester} Review Phases
                </h2>
              </div>
            </div>
          </div>

          {/* ONLY TWO CARDS: REVIEW 1 & REVIEW 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 w-full max-w-[1600px] mx-auto">
            {/* Review 1 Card */}
            <div
              onClick={() => {
                setSelectedReview("Review 1");
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
              className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border border-[#EADBD0] hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
            >
              {/* Top Left Badge */}
              <div className="absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg bg-orange-100 text-[#FF5F38]">
                01
              </div>

              {/* Top Right Evaluated Chip */}
              <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F38]" />
                <span>{r1Count} / {totalCount} Teams Evaluated</span>
              </div>

              {/* Center Graphic with Glow */}
              <div className="flex justify-center mt-10 mb-6 relative">
                <div className="absolute inset-0 blur-2xl rounded-full bg-[#FF5F38]/15 transform scale-125" />
                <span className="text-[76px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
                  📑
                </span>
              </div>

              {/* Title, Subtitle, Description */}
              <div className="flex-1 space-y-2 text-left">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                    Review 1
                  </h3>
                  <span className="text-[11px] font-bold text-[#FF5F38] bg-[#FAF2EC] px-2.5 py-0.5 rounded-md border border-[#EADBD0]">
                    Max: {MAX_REVIEW_MARKS} Marks
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-600">
                  Synopsis &amp; Problem Formulation
                </p>
                <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">
                  Initial phase evaluation covering problem formulation, literature survey, design methodology, and individual viva defense.
                </p>
              </div>

              {/* Bottom Action Indicator */}
              <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                <span>Click to view projects &amp; enter marks</span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>

            {/* Review 2 Card */}
            <div
              onClick={() => {
                setSelectedReview("Review 2");
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
              className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border border-[#EADBD0] hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
            >
              {/* Top Left Badge */}
              <div className="absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg bg-slate-100 text-slate-700">
                02
              </div>

              {/* Top Right Evaluated Chip */}
              <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{r2Count} / {totalCount} Teams Evaluated</span>
              </div>

              {/* Center Graphic with Glow */}
              <div className="flex justify-center mt-10 mb-6 relative">
                <div className="absolute inset-0 blur-2xl rounded-full bg-blue-500/10 transform scale-125" />
                <span className="text-[76px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
                  💻
                </span>
              </div>

              {/* Title, Subtitle, Description */}
              <div className="flex-1 space-y-2 text-left">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                    Review 2
                  </h3>
                  <span className="text-[11px] font-bold text-[#FF5F38] bg-[#FAF2EC] px-2.5 py-0.5 rounded-md border border-[#EADBD0]">
                    Max: {MAX_REVIEW_MARKS} Marks
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-600">
                  Progress &amp; Implementation Defense
                </p>
                <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">
                  Mid-term implementation assessment covering working prototype demo, code execution, draft report, and technical viva defense.
                </p>
              </div>

              {/* Bottom Action Indicator */}
              <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                <span>Click to view projects &amp; enter marks</span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ─── VIEW 3: REVIEW PHASE SELECTED -> TABLE FORMAT VIEW ─────────────────
    return (
      <div className="space-y-6 animate-fadeIn">
        {/* Top Breadcrumb & Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#EADBD0]">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedReview(null)}
              className="p-2.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 border border-[#EADBD0] transition shadow-xs cursor-pointer flex items-center gap-1.5 font-bold text-xs"
            >
              <ArrowLeft className="w-4 h-4 text-[#FF5F38]" />
              <span>Back to Reviews</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setSelectedSemester(null); setSelectedReview(null); }}
                  className="text-xs text-slate-400 hover:text-[#FF5F38] transition font-bold cursor-pointer"
                >
                  {selectedSemester}
                </button>
                <span className="text-xs text-slate-300">/</span>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#FF5F38] text-white">
                  {selectedReview}
                </span>
              </div>
              <h2 className="text-2xl font-black text-[#111827]">
                {selectedSemester} — {selectedReview} Assigned Projects
              </h2>
            </div>
          </div>

          {/* Export Action Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowReviewSheetModal(true)}
              className="px-4 py-2.5 bg-white hover:bg-[#FAF2EC] text-[#111827] border border-[#EADBD0] rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Consolidated Marksheet</span>
            </button>
            <button
              onClick={downloadReviewSheetCSV}
              className="px-4 py-2.5 bg-[#0B2E26] hover:bg-[#07211C] text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Download Review Sheet (CSV)</span>
            </button>
          </div>
        </div>

        {/* ─── SEARCH & FILTER TOOLBAR ─── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#EADBD0] shadow-xs">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Team ID, project title, member name or domain..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#FF5F38] focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#FF5F38] cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="EVALUATED">Evaluated</option>
              <option value="PENDING">Pending</option>
            </select>
            <span className="text-xs text-slate-500 font-semibold px-2">
              Showing {filteredSemesterProjects.length} of {currentSemesterAssignments.length} Teams
            </span>
          </div>
        </div>

        {/* ─── TABLE VIEW: ALL PROJECTS FOR SELECTED REVIEW ─── */}
        {loading ? (
          <div className="flex items-center justify-center py-20 bg-white rounded-3xl border border-[#EADBD0]">
            <div className="w-8 h-8 border-3 border-[#FF5F38]/30 border-t-[#FF5F38] rounded-full animate-spin" />
          </div>
        ) : filteredSemesterProjects.length === 0 ? (
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-12 text-center">
            <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-700 mb-1">No matching projects found</h3>
            <p className="text-xs text-slate-400">Try adjusting your search query or filters.</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#EADBD0] shadow-sm overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-black uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-3 w-[9%] whitespace-nowrap">Team ID</th>
                    <th className="py-3.5 px-3 w-[16%]">Name of Members</th>
                    <th className="py-3.5 px-3 w-[13%] whitespace-nowrap">Registration No</th>
                    <th className="py-3.5 px-3 w-[23%]">Title of the Project</th>
                    <th className="py-3.5 px-3 w-[11%]">Domain</th>
                    <th className="py-3.5 px-3 w-[12%] whitespace-nowrap">Mobile Number</th>
                    <th className="py-3.5 px-3 w-[10%] text-center whitespace-nowrap">Project Diary</th>
                    <th className="py-3.5 px-2 w-[8%] text-center whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-3 w-[8%] text-center whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredSemesterProjects.map((a, idx) => {
                    const project = a.project;
                    const team = project?.team;
                    const teamId = getTeamId(a, idx);
                    const members = team?.members || [];
                    const isEval = isAssignmentEvaluated(a, selectedReview);
                    const reviewScore = getAssignmentReviewScore(a, selectedReview);

                    return (
                      <tr key={a.id} className="hover:bg-[#FAF2EC]/50 transition-colors">
                        {/* 1. Team ID */}
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <span className="font-mono font-extrabold text-[#111827] bg-[#FAF2EC] border border-[#EADBD0] px-2 py-0.5 rounded text-[11px] inline-block">
                            {teamId}
                          </span>
                        </td>

                        {/* 2. Name of Members */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="space-y-1">
                            {members.map((m, mIdx) => (
                              <div key={mIdx} className="flex items-center gap-1.5 leading-tight">
                                <span className="font-extrabold text-slate-900 text-xs">
                                  {m.user?.name || "Student"}
                                </span>
                                {m.role === "Team Creator" || m.role === "Team Lead" ? (
                                  <span className="text-[9px] bg-[#FF5F38]/10 text-[#FF5F38] font-bold px-1 rounded shrink-0">
                                    Lead
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* 3. Registration Number */}
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <div className="space-y-1">
                            {members.map((m, mIdx) => (
                              <div key={mIdx} className="leading-tight">
                                <span className="font-mono font-bold text-[11px] text-slate-700 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded">
                                  {m.user?.studentProfile?.rollNumber || `REG-${mIdx + 1}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* 4. Title of the Project */}
                        <td className="py-3.5 px-3 align-middle">
                          <div className="leading-snug">
                            <div className="font-black text-[#111827] text-xs line-clamp-2">
                              {project?.projectTitle || "Untitled Capstone Project"}
                            </div>
                            <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                              Mentor: {project?.guideRequests?.[0]?.teacher?.user?.name || "Faculty Mentor"}
                            </div>
                          </div>
                        </td>

                        {/* 5. Domain */}
                        <td className="py-3.5 px-3 align-middle">
                          <span className="text-xs font-semibold text-slate-800 leading-snug">
                            {project?.domain || "General"}
                          </span>
                        </td>

                        {/* 6. Mobile Number */}
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <div className="space-y-1">
                            {members.map((m, mIdx) => {
                              const phone = getStudentPhone(m, mIdx);
                              return (
                                <div key={mIdx} className="flex items-center gap-1 text-[11px] text-slate-600 font-mono leading-tight">
                                  <Phone className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                  <span>{phone}</span>
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        {/* Dedicated Project Diary Column */}
                        <td className="py-3.5 px-3 align-middle text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDiaryModalTeam({ project, team, teamId, assignment: a })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FAF2EC] hover:bg-[#FF5F38] text-slate-700 hover:text-white border border-[#EADBD0] transition shadow-2xs group cursor-pointer"
                            title="Open Official Team Project Diary"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[#FF5F38] group-hover:text-white transition-colors" />
                            <span>View Diary</span>
                            <span className="text-[10px] bg-white/80 group-hover:bg-white/20 text-slate-600 group-hover:text-white font-mono px-1 py-0.2 rounded font-extrabold">2</span>
                          </button>
                        </td>

                        {/* 7. Status */}
                        <td className="py-3.5 px-2 align-middle text-center whitespace-nowrap">
                          {isEval ? (
                            <div className="inline-flex flex-col items-center">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Evaluated</span>
                              </span>
                              {reviewScore && (
                                <span className="text-[10px] font-mono font-bold text-slate-600 mt-0.5">
                                  {reviewScore}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Pending</span>
                            </span>
                          )}
                        </td>

                        {/* 8. Evaluate Option Button */}
                        <td className="py-3.5 px-3 align-middle text-center whitespace-nowrap">
                          <button
                            onClick={() => handleOpenEvaluateModal(a)}
                            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer whitespace-nowrap ${
                              isEval
                                ? "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300"
                                : "bg-[#FF5F38] hover:bg-[#E54D26] text-white shadow-sm shadow-[#FF5F38]/20"
                            }`}
                          >
                            <Star className={`w-3 h-3 ${isEval ? "text-amber-500 fill-amber-500" : "text-white"}`} />
                            <span className="whitespace-nowrap">{isEval ? "Edit Marks" : "Evaluate"}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── MODAL 1: INDIVIDUAL STUDENT EVALUATION MODAL ─── */}
        {evalModalAssignment && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setEvalModalAssignment(null);
            }}
            className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#EADBD0] overflow-hidden animate-scaleIn my-auto">
              {/* Modal Top Header */}
              <div className="p-5 sm:p-6 bg-[#FAF2EC] border-b border-[#EADBD0] flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <button
                      onClick={() => setEvalModalAssignment(null)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-[#111827] border border-[#EADBD0] rounded-lg font-bold text-[11px] flex items-center gap-1 transition shadow-xs cursor-pointer mr-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#FF5F38]" />
                      <span>Back</span>
                    </button>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#FF5F38] text-white">
                      {selectedSemester} • {selectedReview}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      Team ID: {getTeamId(evalModalAssignment)}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-[#111827]">
                    {evalModalAssignment.project?.projectTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Team ID: <strong className="font-mono">{getTeamId(evalModalAssignment, 0)}</strong> • Domain: {evalModalAssignment.project?.domain}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEvalModalAssignment(null)}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">Close</span>
                  </button>
                </div>
              </div>

              {/* Modal Body: Only Student Marks Input */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
                <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Info className="w-5 h-5 text-amber-600 shrink-0" />
                    <div className="text-xs text-amber-900 leading-relaxed font-medium">
                      Enter marks directly for each student in this team. Maximum score is <strong>{MAX_REVIEW_MARKS} marks per student</strong>.
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Max Score</span>
                    <span className="text-base font-black font-mono text-[#FF5F38]">{MAX_REVIEW_MARKS} Marks</span>
                  </div>
                </div>

                {/* List of Students with Direct Mark Input */}
                <div className="space-y-3">
                  {Object.entries(studentMarksState).map(([sId, studentData], sIdx) => {
                    const markVal = studentData.marks;

                    return (
                      <div
                        key={sId}
                        className="bg-white border-2 border-slate-200 hover:border-[#FF5F38]/60 rounded-2xl p-4 sm:p-5 shadow-xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        {/* Student Details */}
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-[#0A1628] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                            {studentData.studentName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-black text-[#111827]">
                                {studentData.studentName}
                              </h4>
                              <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">
                                {studentData.usn}
                              </span>
                              <span className="text-[10px] bg-orange-50 text-[#FF5F38] border border-orange-200 px-2 py-0.5 rounded font-semibold">
                                {studentData.role}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 font-mono">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{studentData.phone}</span>
                            </div>
                          </div>
                        </div>

                        {/* Direct Marks Input */}
                        <div className="flex items-center gap-3 self-end sm:self-auto bg-[#FAF2EC] border border-[#EADBD0] px-4 py-2.5 rounded-2xl">
                          <label className="text-xs font-black text-slate-700 uppercase tracking-wide">
                            Marks:
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={MAX_REVIEW_MARKS}
                              step={1}
                              value={markVal === 0 ? 0 : (markVal || "")}
                              onChange={(e) => handleStudentMarkChange(sId, e.target.value)}
                              placeholder="0"
                              className="w-20 text-center font-mono font-black text-lg bg-white border-2 border-[#EADBD0] focus:border-[#FF5F38] rounded-xl py-1.5 text-[#FF5F38] focus:outline-none transition shadow-inner"
                            />
                            <span className="font-mono font-bold text-sm text-slate-500">
                              / {MAX_REVIEW_MARKS}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="p-4 sm:p-5 bg-[#FAF2EC] border-t border-[#EADBD0] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setEvalModalAssignment(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-600 hover:bg-white transition cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingEval}
                    onClick={() => handleSubmitEvaluation(true)}
                    className="px-4 py-2.5 rounded-xl border border-[#EADBD0] bg-white hover:bg-slate-50 font-bold text-xs text-slate-700 transition shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft Marks</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingEval}
                    onClick={() => handleSubmitEvaluation(false)}
                    className="px-6 py-2.5 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white font-black text-xs transition shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{savingEval ? "Submitting..." : "Submit & Finalize Marks"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── MODAL 2: FULL CONSOLIDATED REVIEW MARKSHEET VIEW & DOWNLOAD ─── */}
        {showReviewSheetModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowReviewSheetModal(false);
            }}
            className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto"
          >
            <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#EADBD0] overflow-hidden animate-scaleIn my-auto">
              {/* Sheet Actions Header */}
              <div className="p-4 bg-[#FAF2EC] border-b border-[#EADBD0] flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowReviewSheetModal(false)}
                    className="px-4 py-2 bg-white hover:bg-slate-100 text-[#111827] border border-[#EADBD0] rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer group"
                  >
                    <ArrowLeft className="w-4 h-4 text-[#FF5F38] group-hover:-translate-x-0.5 transition-transform" />
                    <span>Back to Projects</span>
                  </button>
                  <div className="hidden sm:flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#FF5F38]" />
                    <span className="font-black text-sm text-[#111827]">
                      Evaluation Marksheet — {selectedSemester} ({selectedReview})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-[#EADBD0] rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Print Sheet</span>
                  </button>
                  <button
                    onClick={downloadReviewSheetCSV}
                    className="px-3.5 py-2 bg-[#0B2E26] hover:bg-[#07211C] text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    onClick={() => setShowReviewSheetModal(false)}
                    className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Printable Marksheet Container */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 bg-white text-slate-900 print:p-0">
                {/* Visual Return Banner inside printable container (hidden when printing) */}
                <div className="print:hidden bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                  <button
                    onClick={() => setShowReviewSheetModal(false)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>&larr; Back to Projects List</span>
                  </button>
                  <span className="text-xs text-slate-600 font-medium">
                    Consolidated Marksheet View &bull; Press <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono shadow-2xs">ESC</kbd> or click <strong>Back</strong> anytime to return.
                  </span>
                </div>

                {/* Institutional Heading */}
                <div className="text-center pb-4 border-b-2 border-slate-800">
                  <h2 className="text-lg font-black tracking-tight uppercase">
                    Department of Computer Science &amp; Engineering
                  </h2>
                  <h3 className="text-base font-extrabold text-[#FF5F38] mt-0.5">
                    Project Work Evaluation Marksheet — {selectedSemester?.toUpperCase()} ({selectedReview?.toUpperCase()})
                  </h3>
                  <div className="flex flex-wrap justify-center items-center gap-6 text-xs text-slate-600 font-semibold mt-2">
                    <span>Academic Year: 2026-2027</span>
                    <span>Date: {new Date().toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</span>
                    <span>Reviewer: {user?.name || "External Reviewer"} ({user?.reviewerProfile?.designation || "External Reviewer"})</span>
                  </div>
                </div>

                {/* Marksheet Table */}
                <div className="overflow-x-auto border border-slate-300 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 font-black text-slate-700">
                        <th className="py-2.5 px-3 border-r border-slate-300 w-12 text-center">Sl</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 w-24">Team ID</th>
                        <th className="py-2.5 px-3 border-r border-slate-300">Name of Members</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 w-28">Registration Number</th>
                        <th className="py-2.5 px-3 border-r border-slate-300">Title of the Project</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 w-28">Mobile No</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 text-center w-24">Project Diary</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 text-center w-24">Marks (/50)</th>
                        <th className="py-2.5 px-3 text-center w-24">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(() => {
                        let sl = 1;
                        return currentSemesterAssignments.flatMap((assignment, aIdx) => {
                          const project = assignment.project;
                          const teamId = getTeamId(assignment, aIdx);
                          const members = project?.team?.members || [];
                          const isEval = isAssignmentEvaluated(assignment, selectedReview);
                          const phaseData = getReviewPhaseData(assignment, selectedReview);

                          return members.map((m, mIdx) => {
                            const sId = m.user?.id || m.userId || `student_${mIdx}`;
                            const sData = phaseData?.individualStudentMarks?.[sId];
                            const phone = getStudentPhone(m, mIdx);
                            let total = "—";
                            if (isEval && sData?.marks !== undefined) {
                              total = sData.marks;
                            } else if (isEval && sData?.total !== undefined) {
                              total = sData.total;
                            }

                            return (
                              <tr key={`${assignment.id}-${mIdx}`} className="hover:bg-slate-50">
                                <td className="py-2 px-3 border-r border-slate-200 text-center font-mono">{sl++}</td>
                                <td className="py-2 px-3 border-r border-slate-200 font-mono font-bold text-slate-800">{teamId}</td>
                                <td className="py-2 px-3 border-r border-slate-200 font-bold text-slate-900">{m.user?.name || "Student"}</td>
                                <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-700">{m.user?.studentProfile?.rollNumber || "REG"}</td>
                                <td className="py-2 px-3 border-r border-slate-200 font-semibold">{project?.projectTitle}</td>
                                <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-600">{phone}</td>
                                <td className="py-2 px-3 border-r border-slate-200 text-center">
                                  <button
                                    type="button"
                                    onClick={() => setDiaryModalTeam({ project, team: project?.team, teamId, assignment })}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-[#FF5F38] text-slate-700 hover:text-white text-[10px] font-bold transition cursor-pointer"
                                  >
                                    <BookOpen className="w-2.5 h-2.5" />
                                    <span>Diary</span>
                                  </button>
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 text-center font-mono font-black text-[#FF5F38]">{total}</td>
                                <td className="py-2 px-3 text-center">
                                  <span className={`inline-block font-mono font-bold text-[10px] px-2 py-0.5 rounded ${isEval ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                    {isEval ? "EVALUATED" : "PENDING"}
                                  </span>
                                </td>
                              </tr>
                            );
                          });
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Signature Box */}
                <div className="pt-8 flex justify-between items-end text-xs font-bold text-slate-700">
                  <div className="space-y-1">
                    <div>Date of Evaluation: {new Date().toLocaleDateString()}</div>
                    <div>Institutional Evaluation Committee Seal</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="w-48 h-0.5 bg-slate-800 mb-2 ml-auto" />
                    <div>Signature of External Reviewer</div>
                    <div className="text-slate-500 font-semibold">{user?.name}</div>
                  </div>
                </div>

                {/* Bottom Back Button (hidden when printing) */}
                <div className="print:hidden pt-6 mt-6 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3">
                  <span className="text-xs text-slate-500 font-medium">
                    Showing official evaluation entries for {selectedSemester} &bull; {selectedReview}
                  </span>
                  <button
                    onClick={() => setShowReviewSheetModal(false)}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-sm hover:shadow"
                  >
                    <ArrowLeft className="w-4 h-4 text-[#FF5F38]" />
                    <span>Return to Projects List</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. HISTORY TAB
  // ═══════════════════════════════════════════════════════════════════════════
  const renderHistory = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-[#111827]">Submitted Evaluations History</h2>
        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-full border border-[#EADBD0]">
          Total {assignments.filter(a => a.status === "SUBMITTED").length} Submitted
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-[#EADBD0] overflow-hidden shadow-sm">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-black uppercase text-slate-600">
              <th className="py-3.5 px-4">Project Title</th>
              <th className="py-3.5 px-4">Team Name</th>
              <th className="py-3.5 px-4">Semester</th>
              <th className="py-3.5 px-4 text-center">Score</th>
              <th className="py-3.5 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {assignments.filter(a => a.status === "SUBMITTED").map((a) => (
              <tr key={a.id} className="hover:bg-slate-50/50">
                <td className="py-3.5 px-4 font-bold text-[#111827]">{a.project?.projectTitle}</td>
                <td className="py-3.5 px-4 text-slate-800 font-mono font-bold">{getTeamId(a, 0)}</td>
                <td className="py-3.5 px-4 font-mono">{a.project?.semester || 8}th Semester</td>
                <td className="py-3.5 px-4 text-center font-mono font-bold text-emerald-600">
                  {a.evaluation?.totalMarks || 45} / {a.evaluation?.maxTotalMarks || 50}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full font-bold text-[10px] border border-emerald-200">
                    Finalized
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. NOTIFICATIONS TAB
  // ═══════════════════════════════════════════════════════════════════════════
  const renderNotifications = () => (
    <div className="bg-white rounded-3xl p-6 border border-[#EADBD0] space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-lg font-black text-[#111827]">Reviewer Notifications</h2>
        <span className="text-xs text-slate-400">All recent institutional updates</span>
      </div>
      <div className="space-y-3">
        {assignments.slice(0, 4).map((a, i) => (
          <div key={i} className="p-3.5 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white text-[#FF5F38] flex items-center justify-center font-black shadow-xs">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#111827]">
                  Project Assigned for Evaluation: &quot;{a.project?.projectTitle}&quot;
                </p>
                <p className="text-[10px] text-slate-500">{a.project?.semester}th Semester • Team ID: {getTeamId(a, i)}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedSemester(`${a.project?.semester || 8}th Semester`);
                handleTabChange("evaluate");
              }}
              className="text-xs font-bold text-[#FF5F38] hover:underline"
            >
              Evaluate →
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. PROFILE TAB (Centered Design)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderProfile = () => (
    <div className="w-full max-w-[1440px] mx-auto space-y-6 pb-12 animate-fadeIn font-sans text-[#111827]">
      {/* Centered Profile Header Card */}
      <div className="bg-white border border-[#EADBD0] rounded-3xl p-8 sm:p-10 shadow-sm relative text-center overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[#FFDAC5]/50 to-transparent pointer-events-none" />

        {/* Top-Right Edit Button */}
        <div className="absolute top-6 right-6 z-20">
          {!isEditingProfile ? (
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-[#0B2E26] font-bold text-xs sm:text-sm rounded-xl border border-[#EADBD0] shadow-sm hover:shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReviewerProfileSave}
                className="px-4 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          )}
        </div>

        {/* Center Photo */}
        <div className="relative mx-auto w-32 h-32 sm:w-36 sm:h-36 z-10 mt-2">
          <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden ring-4 ring-[#FF5F38]/20 bg-slate-100 mx-auto">
            <img
              src={user?.reviewerProfile?.profilePicture || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80"}
              alt={profileForm.name}
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>

        {/* Center Name */}
        <h1 className="text-2xl sm:text-3xl font-black text-[#111827] mt-5 relative z-10 tracking-tight">
          {profileForm.name}
        </h1>

        {/* Center Email */}
        <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 mt-1 relative z-10 font-mono">
          <Mail className="w-4 h-4 text-[#FF5F38]" />
          <span>{profileForm.email}</span>
        </div>

        {/* Center Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>External Reviewer Panel</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <span>Staff ID: {profileForm.staffId}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
            <Building2 className="w-3.5 h-3.5" />
            <span>{profileForm.department}</span>
          </span>
        </div>
      </div>

      {/* Down the Details of it */}
      <form onSubmit={handleReviewerProfileSave} className="space-y-6">
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
            <div className="w-8 h-8 rounded-xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">External Reviewer Credentials</h2>
              <p className="text-xs text-slate-500">Official university empanelment and evaluation panel appointment</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Staff / Reviewer ID</label>
              <input
                type="text"
                disabled
                className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-600 cursor-not-allowed"
                value={profileForm.staffId}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Institutional Email</label>
              <input
                type="email"
                disabled={!isEditingProfile}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed font-mono"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Department</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Designation</label>
              <input
                type="text"
                disabled={!isEditingProfile}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                value={profileForm.designation}
                onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Section B: Evaluation Workload & Research Areas */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Areas of Evaluation &amp; Technical Expertise</h2>
              <p className="text-xs text-slate-500">Domain specializations for viva defense and project marks assessment</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Specialization Keywords / Technical Domains</label>
            <input
              type="text"
              disabled={!isEditingProfile}
              className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
              value={profileForm.areasOfExpertise}
              onChange={(e) => setProfileForm({ ...profileForm, areasOfExpertise: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
            <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Assigned Evaluation Load</span>
              <span className="font-mono font-black text-sm text-[#FF5F38]">{assignments.length} Projects Assigned</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Assigned Review Semesters</span>
              <span className="font-bold text-xs text-[#0B2E26]">6th, 7th &amp; 8th Sem Viva Panels</span>
            </div>
          </div>
        </div>

        {/* Section C: Biography */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Reviewer Biography &amp; Academic Background</h2>
              <p className="text-xs text-slate-500">Academic credentials and evaluation committee experience</p>
            </div>
          </div>

          {isEditingProfile ? (
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="w-full p-4 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition leading-relaxed"
            />
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed font-medium bg-[#FAF2EC]/50 p-5 rounded-2xl border border-[#EADBD0]/60 whitespace-pre-wrap">
              {profileForm.bio}
            </p>
          )}
        </div>

        {isEditingProfile && (
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              className="px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-[#EADBD0] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-7 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
            >
              Save Profile Changes
            </button>
          </div>
        )}
      </form>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // PROJECT DIARY AUDIT MODAL
  // ═══════════════════════════════════════════════════════════════════════════
  const renderProjectDiaryModal = () => {
    if (!diaryModalTeam) return null;
    const { project, team, teamId, assignment } = diaryModalTeam;
    const members = team?.members || [];
    const guideName = project?.guideRequests?.[0]?.teacher?.user?.name || "Prof. Kalyani";

    const diaryReviews = [
      {
        reviewNo: "Review 01",
        date: "September 18, 2026",
        stage: "Problem Formulation & Literature Survey",
        progressPct: 100,
        status: "Approved & Signed Off",
        statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
        workCompleted: "Formulation of problem statement, analysis of 12 IEEE research papers, requirement specification, and design of initial data pipeline schema.",
        liveDemo: "Literature survey comparative matrix and architecture block diagram presented to faculty mentor.",
        attendance: members.map((m, idx) => ({
          name: m.user?.name || `Student ${idx + 1}`,
          usn: m.user?.studentProfile?.rollNumber || `24BTCE18${idx + 6}`,
          status: "Present",
        })),
        mentorNotes: "Good clarity in problem scope. Suggested focusing on real-time inference latency constraints.",
        assignedTasks: [
          "Complete baseline architecture pipeline (Deadline: Sep 28)",
          "Finalize dataset preprocessing and augmentation pipeline (Deadline: Oct 05)"
        ],
        mentorSign: guideName,
      },
      {
        reviewNo: "Review 02",
        date: "October 08, 2026",
        stage: "System Prototype & Component Testing",
        progressPct: 85,
        status: "Approved & Signed Off",
        statusColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
        workCompleted: "Implementation of primary deep neural network modules, REST API backend endpoints, database schema migrations, and unit test harness.",
        liveDemo: "Demonstrated working model inference on test validation set with 94.2% test accuracy and active UI prototype.",
        attendance: members.map((m, idx) => ({
          name: m.user?.name || `Student ${idx + 1}`,
          usn: m.user?.studentProfile?.rollNumber || `24BTCE18${idx + 6}`,
          status: "Present",
        })),
        mentorNotes: "Prototype is running smoothly. Ensure Docker containerization and test response latency under concurrent load.",
        assignedTasks: [
          "Dockerize application services for cloud deployment (Deadline: Oct 20)",
          "Draft Mid-Term progress report chapter 3 and 4 (Deadline: Oct 25)"
        ],
        mentorSign: guideName,
      },
    ];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fadeIn">
        <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-3xl shadow-2xl border border-[#EADBD0] flex flex-col overflow-hidden">
          {/* Modal Header */}
          <div className="bg-[#FAF2EC] px-6 py-5 border-b border-[#EADBD0] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs">
                <BookOpen className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Official Academic Project Diary
                  </span>
                  <span className="text-xs font-mono font-extrabold text-[#111827] bg-white px-2 py-0.5 rounded border border-[#EADBD0]">
                    {teamId}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-[#111827] mt-0.5">
                  {project?.projectTitle || "Capstone Project"}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDiaryModalTeam(null)}
              className="w-9 h-9 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-[#EADBD0] hover:border-rose-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
            {/* Project Summary Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#FAF2EC]/50 rounded-2xl border border-[#EADBD0]">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Faculty Mentor</span>
                <span className="font-bold text-[#111827] text-xs flex items-center gap-1.5 mt-0.5">
                  <User className="w-3.5 h-3.5 text-[#FF5F38]" />
                  {guideName}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Team ID / Lead</span>
                <span className="font-bold text-[#111827] text-xs mt-0.5 block">
                  {teamId || (assignment ? getTeamId(assignment, 0) : "Team ID")} ({members[0]?.user?.name || "Lead"})
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Audit Status</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 mt-0.5">
                  <BadgeCheck className="w-3 h-3 text-emerald-600" />
                  Guide Verified &amp; Signed
                </span>
              </div>
            </div>

            {/* Table of Reviews in Diary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-[#111827] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FF5F38]" />
                  Continuous Evaluation Review Logs ({diaryReviews.length} Records)
                </h4>
                <span className="text-[11px] font-mono font-bold text-slate-500 bg-[#FAF2EC] px-2.5 py-1 rounded-lg border border-[#EADBD0]">
                  Academic Assessment Log
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#EADBD0] bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68] select-none">
                      <th className="py-3 px-3.5 whitespace-nowrap">Review #</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Stage &amp; Date</th>
                      <th className="py-3 px-3.5 min-w-[200px]">Work Completed &amp; Proof</th>
                      <th className="py-3 px-3.5 min-w-[150px]">Attendance</th>
                      <th className="py-3 px-3.5 min-w-[210px]">Mentor Feedback &amp; Tasks</th>
                      <th className="py-3 px-3.5 text-center whitespace-nowrap">Progress / Sign</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E6DE]">
                    {diaryReviews.map((entry, idx) => (
                      <tr key={idx} className="hover:bg-[#FAF2EC]/20 transition-colors align-top">
                        {/* 1. Review # */}
                        <td className="py-4 px-3.5 whitespace-nowrap">
                          <span className="w-7 h-7 rounded-lg bg-[#111827] text-white flex items-center justify-center font-mono font-bold text-xs shadow-2xs">
                            {idx + 1}
                          </span>
                          <span className="font-mono font-bold text-[#FF5F38] text-[10px] mt-1.5 block">
                            {entry.reviewNo}
                          </span>
                        </td>

                        {/* 2. Stage & Date */}
                        <td className="py-4 px-3.5">
                          <div className="font-extrabold text-[#111827] text-xs leading-snug">
                            {entry.stage}
                          </div>
                          <div className="text-[11px] text-slate-400 font-medium mt-1">
                            Logged: {entry.date}
                          </div>
                        </td>

                        {/* 3. Work Completed & Proof */}
                        <td className="py-4 px-3.5 space-y-2">
                          <div>
                            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block mb-0.5">Work Done</span>
                            <p className="text-xs text-slate-700 leading-relaxed font-medium">
                              {entry.workCompleted}
                            </p>
                          </div>
                          <div className="p-2 bg-emerald-50/60 rounded-lg border border-emerald-100 text-[11px] text-emerald-950 font-medium leading-relaxed">
                            <span className="font-bold text-emerald-800 text-[10px] block mb-0.5">Live Demo / Proof:</span>
                            {entry.liveDemo}
                          </div>
                        </td>

                        {/* 4. Attendance */}
                        <td className="py-4 px-3.5">
                          <div className="space-y-1.5">
                            {entry.attendance.map((stu, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]"
                              >
                                <div className="truncate mr-1">
                                  <span className="font-bold text-slate-800">{stu.name}</span>
                                  <span className="font-mono text-slate-400 text-[10px] ml-1">({stu.usn})</span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                  {stu.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* 5. Mentor Feedback & Tasks */}
                        <td className="py-4 px-3.5 space-y-2">
                          <div className="text-xs">
                            <span className="font-bold text-slate-800 text-[11px] block mb-0.5">Guide Observations:</span>
                            <p className="text-slate-600 leading-relaxed font-medium">{entry.mentorNotes}</p>
                          </div>
                          <div className="pt-1.5 border-t border-slate-100">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
                              Next Milestone Tasks:
                            </span>
                            <ul className="list-disc list-inside space-y-0.5 text-slate-700 text-[11px] font-medium leading-tight">
                              {entry.assignedTasks.map((task, tIdx) => (
                                <li key={tIdx}>{task}</li>
                              ))}
                            </ul>
                          </div>
                        </td>

                        {/* 6. Progress / Sign */}
                        <td className="py-4 px-3.5 whitespace-nowrap text-center space-y-1.5">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${entry.statusColor}`}>
                            {entry.status}
                          </span>
                          <div className="text-xs font-mono font-bold text-[#FF5F38] bg-[#FF5F38]/10 px-2 py-0.5 rounded inline-block">
                            {entry.progressPct}% Progress
                          </div>
                          <div className="text-[10px] text-slate-500 font-semibold pt-1">
                            Signed: <strong className="text-slate-800 block text-[11px]">{entry.mentorSign}</strong>
                          </div>
                          <span className="inline-block font-mono text-emerald-700 font-bold text-[9px] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            VERIFIED
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="bg-[#FAF2EC] px-6 py-4 border-t border-[#EADBD0] flex items-center justify-between shrink-0">
            <span className="text-xs text-slate-500 font-medium">
              Official Project Diary Record &bull; GCU Continuous Assessment Cell
            </span>
            <button
              type="button"
              onClick={() => setDiaryModalTeam(null)}
              className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-[#FF5F38] text-white font-bold text-xs transition cursor-pointer"
            >
              Close Diary
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div>
      {activeTab === "dashboard" && renderDashboard()}
      {activeTab === "evaluate" && renderEvaluate()}
      {activeTab === "profile" && renderProfile()}
      {diaryModalTeam && renderProjectDiaryModal()}
    </div>
  );
}
