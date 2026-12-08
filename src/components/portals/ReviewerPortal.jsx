"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "../../context/AppContext";
import { useNotification } from "@/context/NotificationContext";
import { formatAssignedTeamId } from "@/lib/teamCode";
import {
  INTERNSHIP_STORAGE_KEY_PREFIX,
  INTERNSHIP_REVIEW1_CRITERIA,
  INTERNSHIP_REVIEW2_CRITERIA,
  loadStudentInternshipStore,
  saveStudentInternshipStore,
  dataUrlToBlobUrl,
  hasAnyInternshipUploads,
} from "@/lib/internshipStore";
import {
  Home, ClipboardList, Star, History, Bell, User,
  CheckCircle2, Clock, AlertTriangle, Calendar, Search,
  Filter, Eye, FileText, Download, ChevronRight, X,
  TrendingUp, Award, Clipboard, AlertCircle, Save,
  Send, RotateCcw, ChevronDown, BookOpen, Users,
  Briefcase, Mail, Phone, Building, BadgeCheck,
  ClipboardCheck, FileCheck, FileCheck2, Info, Activity, Printer,
  ArrowLeft, Check, Layers, Sparkles, Pencil, Building2, ShieldCheck, ExternalLink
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
    { key: "projectPlanning", label: "Project Planning and Proposal", maxMarks: 30, desc: "Problem identification, project scope, planning, and proposal clarity." },
    { key: "literatureSurvey", label: "Literature Survey", maxMarks: 20, desc: "Survey of base papers, comparative analysis, and research gaps." },
    { key: "implementation", label: "Implementation and Progress Monitoring", maxMarks: 50, desc: "System design, module progress, code quality, and execution." },
    { key: "presentationReport", label: "Presentation & Report", maxMarks: 25, desc: "Review 1 report formatting, slides, and presentation delivery." },
  ],
  "Review 2": [
    { key: "vivaVoce", label: "Viva voce", maxMarks: 62.5, desc: "Individual technical defense, Q&A competence, and domain mastery." },
    { key: "finalPresentation", label: "Final Project Presentation", maxMarks: 62.5, desc: "Working prototype demo, implementation paper, final report & PPT." },
  ],
};

const MAX_REVIEW_MARKS = 125;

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

/** Compact selection card matching the Projects Review Phases layout. */
function InternshipEvaluationCard({ card, onSelect }) {
  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border border-[#EADBD0] hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
    >
      {/* Top Left Badge */}
      <div className={`absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg ${card.badgeStyle}`}>
        {card.badgeNum}
      </div>

      {/* Top Right Chip (optional) */}
      {card.topChip && (
        <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
          <span>{card.topChip}</span>
        </div>
      )}

      {/* Center Graphic with Glow */}
      <div className="flex justify-center mt-10 mb-6 relative">
        <div className={`absolute inset-0 ${card.glowBg} blur-2xl rounded-full transform scale-125`} />
        <span className="text-[76px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
          {card.emoji}
        </span>
      </div>

      {/* Title, Subtitle, Description */}
      <div className="flex-1 space-y-2 text-left">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
            {card.title}
          </h3>
          {card.maxBadge && (
            <span className="text-[11px] font-bold text-[#FF5F38] bg-[#FAF2EC] px-2.5 py-0.5 rounded-md border border-[#EADBD0] shrink-0">
              {card.maxBadge}
            </span>
          )}
        </div>
        <p className="text-sm font-bold text-slate-600">{card.subtitle}</p>
        <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">{card.description}</p>
      </div>

      {/* Bottom Action Indicator */}
      <div
        className={`mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors ${card.ctaClass || ""}`}
      >
        <span>{card.cta}</span>
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </div>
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
/** @param {{ initialTab?: string }} [props] */
export default function ReviewerPortalContent({ initialTab } = {}) {
  const { user } = useAuth();
  const { data } = useApp();
  const { showToast } = useNotification();
  const searchParams = useSearchParams();
  const router = useRouter();

  const getTeamId = useCallback(
    (assignment, idx = 0) => {
      const team = assignment?.project?.team || assignment;
      const acceptedGuide =
        assignment?.project?.guideRequests?.find((g) => g.status === "ACCEPTED") ||
        assignment?.project?.guideRequests?.[0];
      const mentorName = acceptedGuide?.teacher?.user?.name || team?.mentorName || "";
      const reviewerName = assignment?.reviewer?.name || user?.name || "";
      return formatAssignedTeamId(team, {
        fallbackIndex: idx,
        mentorName,
        reviewerName,
      });
    },
    [user?.name]
  );

  const rawTabParam = searchParams.get("tab");
  const resolvedTab = rawTabParam
    ? (rawTabParam === "projects" || rawTabParam === "history" ? "evaluate" : rawTabParam === "notifications" ? "dashboard" : rawTabParam)
    : "dashboard";
  const [activeTab, setActiveTab] = useState(initialTab || resolvedTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (rawTabParam) {
      setActiveTab(resolvedTab);
    }
  }, [initialTab, rawTabParam, resolvedTab]);

  const handleTabChange = (tab) => {
    const targetTab = (tab === "projects" || tab === "history") ? "evaluate" : (tab === "notifications" ? "dashboard" : tab);
    if (targetTab === "internships") {
      setInternshipSem(null);
      setInternshipReviewPhase(null);
    }
    setActiveTab(targetTab);
    router.push(`/reviewer?tab=${targetTab}`);
  };

  // ─── API Data ─────────────────────────────────────────────────────────────
  const [dashData, setDashData] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  // ─── SEMESTER & REVIEW SELECTION STATE (NEW FORMAT) ───────────────────────
  const [selectedSemester, setSelectedSemester] = useState(() => {
    if (typeof window !== "undefined") {
      return window.sessionStorage.getItem("reviewer_selected_sem") || null;
    }
    return null;
  });
  const [selectedReview, setSelectedReview] = useState(() => {
    if (typeof window !== "undefined") {
      return window.sessionStorage.getItem("reviewer_selected_review") || null;
    }
    return null;
  });
  const [showReviewSheetModal, setShowReviewSheetModal] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (selectedSemester) window.sessionStorage.setItem("reviewer_selected_sem", selectedSemester);
    else window.sessionStorage.removeItem("reviewer_selected_sem");
  }, [selectedSemester]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (selectedReview) window.sessionStorage.setItem("reviewer_selected_review", selectedReview);
    else window.sessionStorage.removeItem("reviewer_selected_review");
  }, [selectedReview]);

  // ─── INDIVIDUAL STUDENT EVALUATION MODAL STATE ────────────────────────────
  const [evalModalAssignment, setEvalModalAssignment] = useState(null);
  const [studentMarksState, setStudentMarksState] = useState({}); // { [userId]: { marks: { crit: val }, remarks: "" } }
  const [teamRemarksState, setTeamRemarksState] = useState("");
  const [savingEval, setSavingEval] = useState(false);

  // ─── PROJECT DIARY & DOCUMENTS MODAL STATE ────────────────────────────────
  const [diaryModalTeam, setDiaryModalTeam] = useState(null);
  const [docsModalTeam, setDocsModalTeam] = useState(null);

  // ─── EVALUATE INTERNSHIPS STATE & LIVE CROSS-TAB SYNC ─────────────────────
  const [internshipSem, setInternshipSem] = useState(null); // null | '7th' | '8th'
  const [internshipReviewPhase, setInternshipReviewPhase] = useState(null); // null | 1 | 2
  const [internshipSearch, setInternshipSearch] = useState("");
  const [internshipTeamFilter, setInternshipTeamFilter] = useState("ALL");
  const [internshipSyncTick, setInternshipSyncTick] = useState(0);
  const [evaluatingInternship, setEvaluatingInternship] = useState(null);
  const [r1EvalForm, setR1EvalForm] = useState({ interimReport: 0, industryAssessment: 0, remarks: "" });
  const [r2EvalForm, setR2EvalForm] = useState({ finalReport: 0, vivaVoce: 0, remarks: "" });
  const [reportRemarksInput, setReportRemarksInput] = useState("");
  const [previewingInternshipDoc, setPreviewingInternshipDoc] = useState(null);
  const [internshipDocsModalStudent, setInternshipDocsModalStudent] = useState(null);

  const getStudentInternshipDocs = (semData, reviewPhase = null) => {
    if (!semData) return [];
    const commonDocs = [
      { key: "offerLetter", label: "Offer Letter", phase: "Common", file: semData.offerLetter },
    ];
    const r1Docs = [
      { key: "review1InterimReportFile", label: "Interim Report", phase: "Review 1 (CIA)", file: semData.review1InterimReportFile },
      { key: "review1PptFile", label: "Review 1 PPT", phase: "Review 1 (CIA)", file: semData.review1PptFile },
    ];
    const r2Docs = [
      { key: "review2EvalSheetFile", label: "Company Eval Sheet", phase: "Review 2 (ESE)", file: semData.review2EvalSheetFile },
      { key: "review2ReportFile", label: "Review 2 Report", phase: "Review 2 (ESE)", file: semData.review2ReportFile },
      { key: "review2PptFile", label: "Review 2 PPT", phase: "Review 2 (ESE)", file: semData.review2PptFile },
      { key: "finalReportFile", label: "Final Internship Report", phase: "Final Phase", file: semData.finalReportFile },
    ];
    if (reviewPhase === 1) return [...commonDocs, ...r1Docs];
    if (reviewPhase === 2) return [...commonDocs, ...r2Docs];
    return [...commonDocs, ...r1Docs, ...r2Docs];
  };

  const openInternshipDocument = (title, file, studentEntry, semData) => {
    if (!file) return;
    const blobUrl = file.dataUrl ? dataUrlToBlobUrl(file.dataUrl) : null;
    setPreviewingInternshipDoc({
      title,
      file,
      blobUrl,
      studentName: semData?.studentName || studentEntry?.name || "Student",
      regNo: semData?.registerNo || studentEntry?.regNo || "",
      companyName: semData?.companyName || "Not specified",
      roleTitle: semData?.roleTitle || "Not specified",
      workMode: semData?.workMode || "Onsite",
      startDate: semData?.startDate || "",
      endDate: semData?.endDate || "",
      industryMentor: semData?.industryMentor || "",
    });
  };

  const closeInternshipDocument = useCallback(() => {
    setPreviewingInternshipDoc(null);
  }, []);

  useEffect(() => {
    const url = previewingInternshipDoc?.blobUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewingInternshipDoc]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncInternships = () => setInternshipSyncTick((t) => t + 1);
    const onVis = () => {
      if (document.visibilityState === "visible") syncInternships();
    };
    window.addEventListener("storage", syncInternships);
    window.addEventListener("nexus-internship-updated", syncInternships);
    window.addEventListener("focus", syncInternships);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("storage", syncInternships);
      window.removeEventListener("nexus-internship-updated", syncInternships);
      window.removeEventListener("focus", syncInternships);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const reviewerInternshipTeams = useMemo(() => {
    const teamsMap = new Map();
    (assignments || []).forEach((assignment, idx) => {
      const team = assignment?.project?.team;
      if (!team || !team.id) return;
      if (!teamsMap.has(team.id)) {
        teamsMap.set(team.id, {
          id: team.id,
          name: team.teamName || team.name || `Team ${idx + 1}`,
          formattedTeamId: getTeamId(assignment, idx),
          members: (team.members || []).map((m, mIdx) => {
            const u = m.user || m;
            return {
              name: u.name || "Student",
              email: u.email || "",
              regNo: u.studentProfile?.rollNumber || m.regNo || m.rollNumber || "N/A",
              phone: getStudentPhone(m, mIdx),
              role: m.role || "Team Member",
            };
          }),
        });
      }
    });

    if (teamsMap.size === 0 && Array.isArray(data?.teams)) {
      const rEmail = (user?.email || "").trim().toLowerCase();
      const rName = (user?.name || "").replace(/^(dr\.?|prof\.?)\s+/i, "").trim().toLowerCase();
      const matched = data.teams.filter((t) => {
        const te = (t.reviewerEmail || "").trim().toLowerCase();
        const tn = (t.reviewerName || "").replace(/^(dr\.?|prof\.?)\s+/i, "").trim().toLowerCase();
        return (rEmail && te === rEmail) || (rName && tn && tn.includes(rName));
      });
      const fallbackTeams = matched.length > 0 ? matched : data.teams;
      fallbackTeams.forEach((team, idx) => {
        if (!team?.id || teamsMap.has(team.id)) return;
        teamsMap.set(team.id, {
          id: team.id,
          name: team.teamName || team.name || `Team ${idx + 1}`,
          formattedTeamId: formatAssignedTeamId(team, {
            fallbackIndex: idx,
            mentorName: team.mentorName || "",
            reviewerName: team.reviewerName || user?.name || "",
          }),
          members: (team.members || []).map((m, mIdx) => ({
            name: m.name || "Student",
            email: m.email || "",
            regNo: m.regNo || m.rollNumber || "N/A",
            phone: m.phoneNumber || m.phone || getStudentPhone(m, mIdx),
            role: m.role || "Team Member",
          })),
        });
      });
    }

    return Array.from(teamsMap.values());
  }, [assignments, data?.teams, getTeamId, user?.email, user?.name]);

  const reviewerInternshipStudents = useMemo(() => {
    const list = [];
    const seenEmails = new Set();
    reviewerInternshipTeams.forEach((team) => {
      (team.members || []).forEach((m, mIdx) => {
        const emailKey = (m.email || `${team.id}-member-${mIdx}`).trim().toLowerCase();
        if (seenEmails.has(emailKey)) return;
        seenEmails.add(emailKey);
        const regNo = m.regNo || "N/A";
        const phone = m.phone || "";
        const resolvedEmail = m.email || `${(m.name || "student").toLowerCase().replace(/[^a-z0-9]/g, "")}@gcu.edu.in`;
        const store = loadStudentInternshipStore(resolvedEmail, m.name, regNo, phone);
        list.push({
          key: `${team.id}_${emailKey}`,
          name: m.name,
          email: resolvedEmail,
          regNo,
          phone,
          role: m.role || "Team Member",
          team,
          formattedTeamId: team.formattedTeamId,
          store,
        });
      });
    });

    return list;
  }, [reviewerInternshipTeams, internshipSyncTick]);

  const openInternshipEvalModal = (studentEntry, semKey, phase = null) => {
    const semData = studentEntry.store[semKey];
    setR1EvalForm({
      interimReport: semData.review1Scores?.interimReport ?? 0,
      industryAssessment: semData.review1Scores?.industryAssessment ?? 0,
      remarks: semData.review1MentorRemarks || "",
    });
    setR2EvalForm({
      finalReport: semData.review2Scores?.finalReport ?? 0,
      vivaVoce: semData.review2Scores?.vivaVoce ?? 0,
      remarks: semData.review2MentorRemarks || "",
    });
    setReportRemarksInput(semData.finalReportMentorRemarks || "");
    setEvaluatingInternship({ student: studentEntry, sem: semKey, phase });
  };

  const handleSaveInternshipReview = (reviewNum) => {
    if (!evaluatingInternship) return;
    const { student, sem } = evaluatingInternship;
    const latestStore = loadStudentInternshipStore(student.email, student.name, student.regNo, student.phone);
    const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const reviewerDisplayName = user?.name || profileForm?.name || "External Reviewer";

    if (reviewNum === 1) {
      const interimReport = Math.min(50, Math.max(0, Number(r1EvalForm.interimReport) || 0));
      const industryAssessment = Math.min(75, Math.max(0, Number(r1EvalForm.industryAssessment) || 0));
      const total = interimReport + industryAssessment;
      latestStore[sem] = {
        ...latestStore[sem],
        review1Scores: { interimReport, industryAssessment },
        review1Total: total,
        review1MentorRemarks: r1EvalForm.remarks,
        review1Completed: true,
        review1CompletedAt: latestStore[sem].review1CompletedAt || today,
        review1EvaluatedBy: reviewerDisplayName,
        review1EvaluatedAt: today,
      };
      saveStudentInternshipStore(student.email, latestStore);
      setInternshipSyncTick((t) => t + 1);
      if (evaluatingInternship.phase === 1) {
        setEvaluatingInternship(null);
      } else {
        setEvaluatingInternship((prev) => ({ ...(prev || {}), student: { ...student, store: latestStore }, sem }));
      }
      if (showToast) {
        showToast(`Saved Review 1 marks (${total}/125) for ${student.name}!`, "success");
      }
    } else {
      const finalReport = Math.min(75, Math.max(0, Number(r2EvalForm.finalReport) || 0));
      const vivaVoce = Math.min(50, Math.max(0, Number(r2EvalForm.vivaVoce) || 0));
      const total = finalReport + vivaVoce;
      latestStore[sem] = {
        ...latestStore[sem],
        review2Scores: { finalReport, vivaVoce },
        review2Total: total,
        review2MentorRemarks: r2EvalForm.remarks,
        review2Completed: true,
        review2CompletedAt: latestStore[sem].review2CompletedAt || today,
        review2EvaluatedBy: reviewerDisplayName,
        review2EvaluatedAt: today,
      };
      saveStudentInternshipStore(student.email, latestStore);
      setInternshipSyncTick((t) => t + 1);
      const hasPendingReportVerification =
        Boolean(latestStore[sem]?.finalReportSubmitted) && !Boolean(latestStore[sem]?.finalReportVerified);
      if (evaluatingInternship.phase === 2 && !hasPendingReportVerification) {
        setEvaluatingInternship(null);
      } else {
        setEvaluatingInternship((prev) => ({ ...(prev || {}), student: { ...student, store: latestStore }, sem }));
      }
      if (showToast) {
        showToast(`Saved Review 2 marks (${total}/125) for ${student.name}!`, "success");
      }
    }
  };

  const handleVerifyInternshipReport = () => {
    if (!evaluatingInternship) return;
    const { student, sem } = evaluatingInternship;
    const latestStore = loadStudentInternshipStore(student.email, student.name, student.regNo, student.phone);
    latestStore[sem] = {
      ...latestStore[sem],
      finalReportVerified: true,
      finalReportMentorRemarks: reportRemarksInput,
    };
    saveStudentInternshipStore(student.email, latestStore);
    setInternshipSyncTick((t) => t + 1);
    setEvaluatingInternship((prev) => ({ ...(prev || {}), student: { ...student, store: latestStore }, sem }));
    if (showToast) {
      showToast(`Verified ${student.name}'s ${sem} Semester Internship Report!`, "success");
    }
  };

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
  const fetchAssignments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/reviewer/assignments", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
      }
    } catch (err) {
      console.error("Error fetching assignments:", err);
    } finally {
      setAssignmentsLoading(false);
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/reviewer/dashboard");
      if (res.ok) {
        const data = await res.json();
        setDashData(data);
      }
    } catch (e) {
      console.error("Failed to fetch dashboard:", e);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/reviewer/history");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (e) {
      console.error("Failed to fetch history:", e);
    } finally {
      if (!silent) setLoading(false);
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

  const lastFocusSyncRef = useRef(0);

  useEffect(() => {
    lastFocusSyncRef.current = Date.now();
    if (activeTab === "dashboard") {
      fetchDashboard();
      fetchAssignments(true);
    } else if (activeTab === "evaluate" || activeTab === "internships") fetchAssignments(assignments.length > 0);
    else if (activeTab === "history") fetchHistory();
    else if (activeTab === "profile") fetchProfile();

    const syncOnFocus = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 25000) return;
      lastFocusSyncRef.current = now;
      if (activeTab === "dashboard") {
        fetchDashboard(true);
        fetchAssignments(true);
      } else if (activeTab === "evaluate" || activeTab === "internships") fetchAssignments(true);
      else if (activeTab === "history") fetchHistory(true);
      else if (activeTab === "profile") fetchProfile();
    };
    window.addEventListener("focus", syncOnFocus);
    document.addEventListener("visibilitychange", syncOnFocus);
    return () => {
      window.removeEventListener("focus", syncOnFocus);
      document.removeEventListener("visibilitychange", syncOnFocus);
    };
  }, [activeTab, fetchDashboard, fetchAssignments, fetchHistory, fetchProfile]);

  // Escape key handler to close open modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowReviewSheetModal(false);
        setEvalModalAssignment(null);
        setDiaryModalTeam(null);
        setDocsModalTeam(null);
        setEvaluatingInternship(null);
        closeInternshipDocument();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeInternshipDocument]);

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
      const teamId = getTeamId(a, idx).toLowerCase();
      const members = (a.project?.team?.members || []).map(m => m.user?.name?.toLowerCase() || "").join(" ");
      const q = searchQuery.toLowerCase();

      const matchSearch = !q || title.includes(q) || team.includes(q) || teamId.includes(q) || members.includes(q);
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
        const avg = Math.round((studentScores.reduce((a, b) => a + b, 0) / studentScores.length) * 10) / 10;
        return `${avg} / ${MAX_REVIEW_MARKS}`;
      }
    }
    if (phaseData.totalMarks !== undefined) {
      return `${Math.round(phaseData.totalMarks * 10) / 10} / ${MAX_REVIEW_MARKS}`;
    }
    return null;
  }

  // ─── OPEN EVALUATION MODAL FOR A TEAM ──────────────────────────────────────
  const activeRubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];

  const handleOpenEvaluateModal = (assignment) => {
    setEvalModalAssignment(assignment);
    const members = assignment.project?.team?.members || [];
    const phaseData = getReviewPhaseData(assignment, selectedReview);
    const rubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];

    const initialStudentMarks = {};
    members.forEach((m, idx) => {
      const uId = m.user?.id || m.userId || `student_${idx}`;
      const savedStudent = phaseData?.individualStudentMarks?.[uId];

      const savedCriteria = savedStudent?.criteria || {};
      const criteriaState = {};
      let criteriaSum = 0;
      let hasCriteriaValues = false;
      rubric.forEach((crit) => {
        const raw = savedCriteria[crit.key];
        if (raw !== undefined && raw !== null && raw !== "") {
          criteriaState[crit.key] = Number(raw);
          criteriaSum += Number(raw) || 0;
          hasCriteriaValues = true;
        } else {
          criteriaState[crit.key] = "";
        }
      });

      let existingTotal = 0;
      if (hasCriteriaValues) {
        existingTotal = criteriaSum;
      } else if (typeof savedStudent?.marks === "number") {
        existingTotal = savedStudent.marks;
      } else if (typeof savedStudent?.total === "number") {
        existingTotal = savedStudent.total;
      }

      initialStudentMarks[uId] = {
        studentName: m.user?.name || `Student ${idx + 1}`,
        usn: m.user?.studentProfile?.rollNumber || `USN-${idx + 1}`,
        role: m.role || "Team Member",
        phone: getStudentPhone(m, idx),
        criteria: criteriaState,
        marks: existingTotal,
      };
    });

    setStudentMarksState(initialStudentMarks);
  };

  const handleCriterionMarkChange = (studentId, critKey, maxMarks, val) => {
    const rubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];
    setStudentMarksState((prev) => {
      const current = prev[studentId] || { criteria: {}, marks: 0 };
      const prevCriteria = current.criteria || {};
      let nextVal = "";
      if (val !== "") {
        const parsed = parseFloat(val);
        nextVal = Math.min(maxMarks, Math.max(0, isNaN(parsed) ? 0 : parsed));
      }
      const nextCriteria = { ...prevCriteria, [critKey]: nextVal };
      const total = rubric.reduce((acc, c) => {
        const v = nextCriteria[c.key];
        return acc + (v === "" || v === undefined ? 0 : Number(v) || 0);
      }, 0);
      return {
        ...prev,
        [studentId]: {
          ...current,
          criteria: nextCriteria,
          marks: Math.round(total * 10) / 10,
        },
      };
    });
  };

  const calculateStudentTotal = (studentId) => {
    const rubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];
    const student = studentMarksState[studentId];
    if (!student) return 0;
    const criteria = student.criteria || {};
    const hasAnyCrit = rubric.some((c) => criteria[c.key] !== "" && criteria[c.key] !== undefined);
    if (hasAnyCrit) {
      const sum = rubric.reduce((acc, c) => acc + (Number(criteria[c.key]) || 0), 0);
      return Math.round(sum * 10) / 10;
    }
    return Number(student.marks) || 0;
  };

  // ─── SAVE / SUBMIT EVALUATION ─────────────────────────────────────────────
  const handleSubmitEvaluation = async (isDraft = false) => {
    if (!evalModalAssignment) return;
    setSavingEval(true);

    try {
      const rubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];
      const studentTotals = Object.keys(studentMarksState).map(sId => calculateStudentTotal(sId));
      const teamAvg = studentTotals.length > 0 ? Math.round((studentTotals.reduce((a, b) => a + b, 0) / studentTotals.length) * 10) / 10 : 0;

      const currentStudentMarksPayload = Object.entries(studentMarksState).reduce((acc, [sId, sData]) => {
        const criteriaOut = {};
        rubric.forEach((c) => {
          criteriaOut[c.key] = Number(sData.criteria?.[c.key]) || 0;
        });
        const total = calculateStudentTotal(sId);
        acc[sId] = {
          studentName: sData.studentName,
          usn: sData.usn,
          role: sData.role,
          phone: sData.phone,
          criteria: criteriaOut,
          marks: total,
          total,
        };
        return acc;
      }, {});

      // Preserve existing review phases so Review 1 and Review 2 are stored independently
      let existingData = {};
      try {
        existingData = JSON.parse(evalModalAssignment.evaluation?.criteriaMarks || "{}");
      } catch { }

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

  const getDocsForReviewPhase = (project, team, reviewPhase) => {
    const allDocs = Array.isArray(team?.documents)
      ? team.documents
      : Array.isArray(project?.documents)
      ? project.documents
      : [];
    if (!reviewPhase) return allDocs;
    const isR2 = String(reviewPhase).toLowerCase().includes("2") || reviewPhase === "review2";
    const targetKey = isR2 ? "review2" : "review1";
    const targetLabel = isR2 ? "Review 2" : "Review 1";
    return allDocs.filter((d) => {
      if (d?.reviewKey) return d.reviewKey === targetKey;
      const lbl = `${d?.reviewPhase || ""} ${d?.reviewId || ""} ${d?.title || ""}`;
      if (lbl.toLowerCase().includes("review 1")) return !isR2;
      if (lbl.toLowerCase().includes("review 2")) return isR2;
      return true;
    });
  };

  // ─── CSV EXPORT HELPER ────────────────────────────────────────────────────
  const downloadReviewSheetCSV = () => {
    if (!selectedSemester) return;

    const rubric = REVIEW_RUBRICS[selectedReview || "Review 1"] || REVIEW_RUBRICS["Review 1"];
    const critHeaders = rubric.map((c) => `"${c.label} (/${c.maxMarks})"`).join(",");
    let csvContent = `Sl No,Team ID,Name,Roll Number,${critHeaders},Total (/${MAX_REVIEW_MARKS})\n`;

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

        const critVals = rubric.map((c) => {
          const v = sInfo?.criteria?.[c.key];
          return isEval && v !== undefined && v !== "" ? v : "—";
        }).join(",");

        let sMarks = "—";
        if (isEval && sInfo?.marks !== undefined) {
          sMarks = sInfo.marks;
        } else if (isEval && sInfo?.total !== undefined) {
          sMarks = sInfo.total;
        }

        csvContent += `${slNo++},"${teamId}","${sName}","${usn}",${critVals},${sMarks}\n`;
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
  const renderDashboard = () => {
    const totalAssigned = assignments.length;
    const completedList = assignments.filter((a) => a.status === "SUBMITTED" || (a.evaluation && !a.evaluation.isDraft));
    const completedCount = completedList.length;
    const pendingCount = Math.max(0, totalAssigned - completedCount);
    const scoredList = completedList.filter((a) => typeof a.evaluation?.totalMarks === "number");
    const avgScoreValue = scoredList.length > 0
      ? (scoredList.reduce((acc, a) => acc + Number(a.evaluation.totalMarks || 0), 0) / scoredList.length).toFixed(1)
      : "—";

    return (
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
          value={totalAssigned}
          subtext="Across 6th, 7th & 8th Sem"
        />
        <StatCard
          icon={CheckCircle2}
          label="Evaluations Completed"
          value={completedCount}
          subtext="Final marks submitted"
        />
        <StatCard
          icon={Clock}
          label="Pending Phase Reviews"
          value={pendingCount}
          subtext="Ready for Review 1 & 2"
        />
        <StatCard
          icon={Award}
          label="Average Score"
          value={avgScoreValue}
          subtext={scoredList.length > 0 ? `Out of ${MAX_REVIEW_MARKS} per review` : "No submitted marks yet"}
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
            <span>{totalAssigned} Assigned {totalAssigned === 1 ? "Team" : "Teams"}</span>
          </span>
        </div>

        {/* 3 Semester Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SEMESTERS_CONFIG.map((sem) => {
            const semTeams = assignments.filter((a) => (a.project?.semester || 8) === sem.semNum);
            const totalStudents = semTeams.reduce((acc, a) => acc + (a.project?.team?.members?.length || 0), 0);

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
  };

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
                <span>
                  {assignmentsLoading && assignments.length === 0
                    ? "Loading Teams..."
                    : `Total ${assignments.length} Assigned Teams`}
                </span>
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
          {/* Top Breadcrumb & Header: Back button UP, 6th Sem details DOWN */}
          <div className="space-y-3 pb-3 border-b border-[#EADBD0]">
            <div>
              <button
                onClick={() => setSelectedSemester(null)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FAF2EC] text-slate-700 hover:text-[#FF5F38] border border-[#EADBD0] transition shadow-2xs cursor-pointer font-bold text-xs group"
              >
                <ArrowLeft className="w-4 h-4 text-[#FF5F38] group-hover:-translate-x-0.5 transition-transform" />
                <span>Back to Semesters</span>
              </button>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#FF5F38]/10 text-[#FF5F38]">
                  {selectedSemester}
                </span>
                <span className="text-xs text-slate-400 font-medium">Evaluation Portal</span>
              </div>
              <h2 className="text-2xl font-black text-[#111827] mt-0.5">
                {selectedSemester} Review Phases
              </h2>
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
                  CIA • Continuous Internal Assessment
                </p>
                <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">
                  4 Components: Project Planning &amp; Proposal (30 M), Literature Survey (20 M), Implementation &amp; Progress (50 M), Presentation &amp; Report (25 M).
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
                  ESE • End Semester Examination
                </p>
                <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">
                  2 Components: Viva voce (62.5 M) and Final Project Presentation (62.5 M) — 125 Marks total (250 Marks combined with Review 1).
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
        {/* Top Navigation & Header Row */}
        <div className="space-y-4 pb-5 border-b border-[#EADBD0]">
          {/* Row 1: Back Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedReview(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#FAF2EC] text-slate-700 hover:text-[#FF5F38] border border-[#EADBD0] transition shadow-2xs cursor-pointer font-bold text-xs group"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#FF5F38] group-hover:-translate-x-0.5 transition-transform" />
                <span>Back to Review Phases</span>
              </button>
              <button
                onClick={() => { setSelectedSemester(null); setSelectedReview(null); }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/70 hover:bg-white text-slate-600 hover:text-[#111827] border border-[#EADBD0] transition font-bold text-xs cursor-pointer"
              >
                <span>Back to Semesters</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">{selectedSemester}</span>
              <span className="text-xs text-slate-300">/</span>
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FF5F38] text-white">
                {selectedReview}
              </span>
            </div>
          </div>

          {/* Row 2: Page Heading + Export Actions Side-by-Side */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
              {selectedSemester} — {selectedReview} Assigned Projects
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => setShowReviewSheetModal(true)}
                className="px-3.5 py-2 bg-white hover:bg-[#FAF2EC] text-[#111827] border border-[#EADBD0] rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-2xs cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-[#FF5F38]" />
                <span>Consolidated Marksheet</span>
              </button>
              <button
                onClick={downloadReviewSheetCSV}
                className="px-3.5 py-2 bg-[#0B2E26] hover:bg-[#07211C] text-white rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Download Review Sheet (CSV)</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── SEARCH & FILTER TOOLBAR ─── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#EADBD0] shadow-xs">
          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Team ID, project title, or member name..."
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
                    <th className="py-3.5 px-3 w-[18%]">Name of Members</th>
                    <th className="py-3.5 px-3 w-[13%] whitespace-nowrap">Registration No</th>
                    <th className="py-3.5 px-3 w-[23%]">Title of the Project</th>
                    <th className="py-3.5 px-3 w-[12%] whitespace-nowrap">Mobile Number</th>
                    <th className="py-3.5 px-2 w-[11%] text-center whitespace-nowrap">Diary &amp; Docs</th>
                    <th className="py-3.5 px-2 w-[7%] text-center whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-3 w-[7%] text-center whitespace-nowrap">Action</th>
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

                        {/* 5. Mobile Number */}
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

                        {/* 6. Project Diary & Review Documents */}
                        <td className="py-3.5 px-2 align-middle text-center whitespace-nowrap">
                          {(() => {
                            const diaryCount = Array.isArray(team?.projectDiary) ? team.projectDiary.length : 0;
                            const phaseDocs = getDocsForReviewPhase(project, team, selectedReview);
                            return (
                              <div className="inline-flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setDiaryModalTeam({ project, team, teamId, assignment: a })}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FAF2EC] hover:bg-[#FF5F38] text-slate-700 hover:text-white border border-[#EADBD0] transition shadow-2xs group cursor-pointer"
                                  title="Open Official Team Project Diary"
                                >
                                  <BookOpen className="w-3 h-3 text-[#FF5F38] group-hover:text-white transition-colors" />
                                  <span>Diary</span>
                                  {diaryCount > 0 && (
                                    <span className="text-[9px] bg-white/80 group-hover:bg-white/20 text-slate-600 group-hover:text-white font-mono px-1 rounded font-extrabold">
                                      {diaryCount}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDocsModalTeam({ project, team, teamId, assignment: a, reviewPhase: selectedReview })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#0B2E26]/5 hover:bg-[#0B2E26] text-[#0B2E26] hover:text-white border border-[#0B2E26]/20 transition shadow-2xs group cursor-pointer"
                                  title={`View ${selectedReview || "Review"} Uploaded Documents`}
                                >
                                  <FileText className="w-3 h-3 text-[#0B2E26] group-hover:text-white transition-colors" />
                                  <span>Docs</span>
                                  {phaseDocs.length > 0 && (
                                    <span className="text-[9px] bg-white/90 group-hover:bg-white/20 text-[#0B2E26] group-hover:text-white font-mono px-1 rounded font-extrabold">
                                      {phaseDocs.length}
                                    </span>
                                  )}
                                </button>
                              </div>
                            );
                          })()}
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
                            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer whitespace-nowrap ${isEval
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
            <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#EADBD0] overflow-hidden animate-scaleIn my-auto">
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
                    Team ID: <strong className="font-mono">{getTeamId(evalModalAssignment, 0)}</strong>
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

              {/* Modal Body: Clean Minimal Marks Table */}
              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                <div className="border border-[#EADBD0] rounded-2xl overflow-x-auto bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-slate-700">
                        <th className="py-3 px-4 font-bold text-xs min-w-[170px]">Student</th>
                        {activeRubric.map((crit) => (
                          <th key={crit.key} className="py-3 px-3 text-center font-bold text-xs min-w-[125px]">
                            <div className="text-[#111827] leading-snug">{crit.label}</div>
                            <div className="text-[11px] font-mono font-semibold text-slate-500 mt-0.5">
                              (Max {crit.maxMarks})
                            </div>
                          </th>
                        ))}
                        <th className="py-3 px-4 text-center font-bold text-xs min-w-[100px] border-l border-[#EADBD0] bg-[#FFF4EE] whitespace-nowrap">
                          <div className="text-[#111827]">Total</div>
                          <div className="text-[11px] font-mono font-semibold text-[#FF5F38] mt-0.5">
                            (/ {MAX_REVIEW_MARKS})
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBD0]/70">
                      {Object.entries(studentMarksState).map(([sId, studentData]) => {
                        const totalScore = calculateStudentTotal(sId);

                        return (
                          <tr key={sId} className="hover:bg-[#FAF2EC]/25 transition-colors">
                            <td className="py-3.5 px-4 align-middle">
                              <div className="font-bold text-sm text-[#111827]">
                                {studentData.studentName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                {studentData.usn}
                              </div>
                            </td>

                            {activeRubric.map((crit) => {
                              const cVal = studentData.criteria?.[crit.key];
                              return (
                                <td key={crit.key} className="py-3.5 px-3 align-middle text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    max={crit.maxMarks}
                                    step={0.5}
                                    value={cVal === 0 ? 0 : (cVal ?? "")}
                                    onChange={(e) => handleCriterionMarkChange(sId, crit.key, crit.maxMarks, e.target.value)}
                                    placeholder="0"
                                    className="w-20 text-center font-mono font-bold text-sm bg-white border border-[#EADBD0] focus:border-[#FF5F38] rounded-xl py-1.5 text-[#111827] focus:outline-none transition"
                                  />
                                </td>
                              );
                            })}

                            <td className="py-3.5 px-4 align-middle text-center bg-[#FFF8F4]/60 border-l border-[#EADBD0] whitespace-nowrap">
                              <span className="font-mono font-black text-base text-[#FF5F38]">
                                {totalScore}
                              </span>
                              <span className="font-mono text-xs text-slate-400 ml-1">
                                / {MAX_REVIEW_MARKS}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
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
              <div className="px-5 py-3.5 bg-[#FAF2EC] border-b border-[#EADBD0] flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#FF5F38] shrink-0" />
                  <span className="font-black text-sm text-[#111827]">
                    Evaluation Marksheet — {selectedSemester} ({selectedReview})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-[#EADBD0] rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Print</span>
                  </button>
                  <button
                    onClick={downloadReviewSheetCSV}
                    className="px-3.5 py-1.5 bg-[#0B2E26] hover:bg-[#07211C] text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    onClick={() => setShowReviewSheetModal(false)}
                    className="p-2 bg-white hover:bg-slate-100 text-slate-600 border border-[#EADBD0] rounded-xl transition cursor-pointer"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Printable Marksheet Container */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 bg-white text-slate-900 print:p-0">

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
                        <th className="py-2.5 px-3 border-r border-slate-300 w-28 whitespace-nowrap">Team ID</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 min-w-[140px]">Name</th>
                        <th className="py-2.5 px-3 border-r border-slate-300 w-32 whitespace-nowrap">Roll Number</th>
                        {activeRubric.map((crit) => (
                          <th key={crit.key} className="py-2.5 px-3 border-r border-slate-300 text-center min-w-[110px]">
                            <div className="leading-snug">{crit.label}</div>
                            <div className="text-[10px] font-mono text-slate-500 mt-0.5">(/{crit.maxMarks})</div>
                          </th>
                        ))}
                        <th className="py-2.5 px-3 text-center w-24 bg-[#FFF4EE] whitespace-nowrap">
                          <div>Total</div>
                          <div className="text-[10px] font-mono text-[#FF5F38] mt-0.5">(/{MAX_REVIEW_MARKS})</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {currentSemesterAssignments.flatMap((assignment, aIdx) => {
                        const project = assignment.project;
                        const teamId = getTeamId(assignment, aIdx);
                        const members = project?.team?.members || [];
                        const isEval = isAssignmentEvaluated(assignment, selectedReview);
                        const phaseData = getReviewPhaseData(assignment, selectedReview);

                        return members.map((m, mIdx) => {
                          const sId = m.user?.id || m.userId || `student_${mIdx}`;
                          const sData = phaseData?.individualStudentMarks?.[sId];
                          let total = "—";
                          if (isEval && sData?.marks !== undefined) {
                            total = sData.marks;
                          } else if (isEval && sData?.total !== undefined) {
                            total = sData.total;
                          }

                          return (
                            <tr key={`${assignment.id}-${mIdx}`} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-bold text-slate-800 whitespace-nowrap">{teamId}</td>
                              <td className="py-2.5 px-3 border-r border-slate-200 font-bold text-slate-900">{m.user?.name || "Student"}</td>
                              <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-slate-700 whitespace-nowrap">{m.user?.studentProfile?.rollNumber || "—"}</td>
                              {activeRubric.map((crit) => {
                                const cVal = sData?.criteria?.[crit.key];
                                const displayVal = isEval && cVal !== undefined && cVal !== "" ? cVal : "—";
                                return (
                                  <td key={crit.key} className="py-2.5 px-3 border-r border-slate-200 text-center font-mono font-semibold text-slate-800">
                                    {displayVal}
                                  </td>
                                );
                              })}
                              <td className="py-2.5 px-3 text-center font-mono font-black text-[#FF5F38] bg-[#FFF8F4]/60 whitespace-nowrap">{total}</td>
                            </tr>
                          );
                        });
                      })}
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
    const guideName = project?.guideRequests?.[0]?.teacher?.user?.name || "Pending Assignment";

    const rawDiary = Array.isArray(team?.projectDiary)
      ? team.projectDiary
      : Array.isArray(project?.projectDiary)
        ? project.projectDiary
        : [];

    const diaryReviews = rawDiary.map((entry, idx) => {
      const workItems = [];
      if (entry.workCompleted) workItems.push(entry.workCompleted);
      if (entry.workDemonstrated) workItems.push(`Demo: ${entry.workDemonstrated}`);
      if (entry.problemsFaced) workItems.push(`Challenges: ${entry.problemsFaced}`);
      const presentNames = Array.isArray(entry.studentsPresent) && entry.studentsPresent.length > 0
        ? entry.studentsPresent
        : members
          .filter((m) => entry.attendanceMap?.[m.user?.name || m.name] === "Present")
          .map((m) => m.user?.name || m.name);

      return {
        reviewNo: entry.reviewNumber || `Review ${String(idx + 1).padStart(2, "0")}`,
        date: entry.date || "—",
        stage: entry.stage || "Development",
        progressPct: entry.progressPercent ?? 0,
        status: entry.status || "Pending",
        keyWork: workItems.length > 0 ? workItems : ["Review entry submitted"],
        attendance: presentNames.map((n) => ({ name: String(n).split(" ")[0], status: "Present" })),
        mentorRemarks: entry.mentorFeedback || (entry.status === "Approved" ? "Approved by mentor." : "Awaiting mentor evaluation."),
        mentorSign: entry.mentorName || guideName,
      };
    });

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fadeIn">
        <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-3xl shadow-2xl border border-[#EADBD0] flex flex-col overflow-hidden">
          {/* Modal Header */}
          <div className="bg-[#FAF2EC] px-5 py-4 border-b border-[#EADBD0] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs shrink-0">
                <BookOpen className="w-4 h-4 text-emerald-400" />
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
                <h3 className="text-sm sm:text-base font-black text-[#111827] mt-0.5 truncate max-w-[500px]">
                  {project?.projectTitle || "Capstone Project"}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDiaryModalTeam(null)}
              className="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-[#EADBD0] hover:border-rose-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
            {/* Project Summary Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#FAF2EC]/50 rounded-2xl border border-[#EADBD0]">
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
                {diaryReviews.length === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] bg-amber-100 text-amber-800 border border-amber-200 mt-0.5">
                    Pending Diary Submissions
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 mt-0.5">
                    <BadgeCheck className="w-3 h-3 text-emerald-600" />
                    Guide Verified &amp; Signed
                  </span>
                )}
              </div>
            </div>

            {/* Table of Reviews in Diary */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs sm:text-sm font-black text-[#111827] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#FF5F38]" />
                  Continuous Evaluation Review Logs ({diaryReviews.length} Records)
                </h4>
                <span className="text-[10px] font-mono font-bold text-slate-500 bg-[#FAF2EC] px-2 py-0.5 rounded-md border border-[#EADBD0]">
                  Academic Year 2025 - 2026
                </span>
              </div>

              {diaryReviews.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#EADBD0] bg-[#FAF2EC]/40 py-10 px-6 text-center space-y-1.5">
                  <p className="text-sm font-black text-slate-600">No Project Diary Logs Submitted Yet</p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Submitted project review logs from the team and mentor sign-offs will appear here once recorded.
                  </p>
                </div>
              ) : (
                <div className="w-full rounded-2xl border border-[#EADBD0] bg-white overflow-hidden shadow-2xs">
                  <table className="w-full table-fixed text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68] select-none">
                        <th className="py-2.5 px-3 w-[12%]">Review #</th>
                        <th className="py-2.5 px-3 w-[20%]">Stage</th>
                        <th className="py-2.5 px-3 w-[36%]">Key Work Completed</th>
                        <th className="py-2.5 px-3 w-[14%]">Attendance</th>
                        <th className="py-2.5 px-3 w-[18%]">Mentor Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E6DE]">
                      {diaryReviews.map((entry, idx) => (
                        <tr key={idx} className="hover:bg-[#FAF2EC]/20 transition-colors align-top">
                          {/* 1. Review # */}
                          <td className="py-3 px-3">
                            <span className="font-bold text-[#111827] text-xs block">
                              {entry.reviewNo}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                              {entry.date}
                            </span>
                            <span className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 mt-1.5">
                              {entry.status} ({entry.progressPct}%)
                            </span>
                          </td>

                          {/* 2. Stage */}
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800 text-[11px] leading-snug">
                              {entry.stage}
                            </div>
                          </td>

                          {/* 3. Key Work Completed (Main points only) */}
                          <td className="py-3 px-3">
                            <ul className="space-y-1 text-slate-700 text-[11px] leading-tight">
                              {entry.keyWork.map((point, pIdx) => (
                                <li key={pIdx} className="flex items-start gap-1.5">
                                  <span className="text-[#FF5F38] font-bold text-xs leading-none shrink-0 mt-0.5">•</span>
                                  <span>{point}</span>
                                </li>
                              ))}
                            </ul>
                          </td>

                          {/* 4. Attendance */}
                          <td className="py-3 px-3">
                            <div className="space-y-1">
                              {entry.attendance.map((stu, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/80 mr-1 mb-0.5"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  {stu.name} (P)
                                </div>
                              ))}
                            </div>
                          </td>

                          {/* 5. Mentor Remarks */}
                          <td className="py-3 px-3">
                            <p className="text-[11px] text-slate-700 leading-snug font-medium">
                              {entry.mentorRemarks}
                            </p>
                            <div className="mt-1.5 text-[10px] text-slate-400">
                              Signed: <strong className="text-slate-700">{entry.mentorSign}</strong>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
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
  // REVIEW DOCUMENTS MODAL (Review 1 & Review 2 Student Submissions)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderProjectDocsModal = () => {
    if (!docsModalTeam) return null;
    const { project, team, teamId, reviewPhase } = docsModalTeam;
    const effectivePhase = reviewPhase || selectedReview || "Review 1";
    const isR2 = String(effectivePhase).toLowerCase().includes("2");
    const phaseLabel = isR2 ? "Review 2 (ESE)" : "Review 1 (CIA)";
    const activeDocs = getDocsForReviewPhase(project, team, effectivePhase);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fadeIn">
        <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-3xl shadow-2xl border border-[#EADBD0] flex flex-col overflow-hidden">
          <div className="bg-[#FAF2EC] px-6 py-4 border-b border-[#EADBD0] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs shrink-0">
                <FileText className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                    {phaseLabel} Documents
                  </span>
                  <span className="text-xs font-mono font-extrabold text-[#111827] bg-white px-2 py-0.5 rounded border border-[#EADBD0] whitespace-nowrap">
                    {teamId}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-[#111827] mt-0.5 truncate">
                  {project?.projectTitle || "Capstone Project"}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDocsModalTeam(null)}
              className="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-[#EADBD0] hover:border-rose-200 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto">
            {activeDocs.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 py-14 bg-[#FAF2EC]/40 rounded-2xl border-2 border-dashed border-[#EADBD0] p-8 text-center">
                <FileText className="w-11 h-11 mb-3 text-slate-300" />
                <p className="text-sm font-black text-slate-600">
                  No Documents Uploaded for {phaseLabel} Yet
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-md">
                  Reports and presentations uploaded by students for {phaseLabel} will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="border border-[#EADBD0] rounded-2xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full table-fixed text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-slate-600">
                      <th className="py-3 px-4 w-[44%]">Document</th>
                      <th className="py-3 px-3 w-[22%]">Type</th>
                      <th className="py-3 px-3 w-[16%]">Uploaded</th>
                      <th className="py-3 px-4 w-[18%] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADBD0]/70">
                    {activeDocs.map((doc, idx) => (
                      <tr key={doc.id || idx} className="hover:bg-[#FAF2EC]/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#111827] truncate" title={doc.fileName || doc.title || doc.name}>
                            {doc.fileName || doc.title || doc.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {doc.size || "Uploaded"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-[10px] font-bold bg-[#0B2E26] text-white px-2.5 py-1 rounded-lg">
                            {doc.type || "Report"}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-mono text-slate-600 font-semibold">
                          {doc.uploadedAt || doc.date || "—"}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (doc.dataUrl || doc.hasDataUrl) {
                                let dataUrl = doc.dataUrl;
                                if (!dataUrl && doc.id && (team?.id || project?.teamId)) {
                                  try {
                                    const teamKey = team?.id || project?.teamId;
                                    const res = await fetch(
                                      `/api/teams/${encodeURIComponent(teamKey)}/project?docId=${encodeURIComponent(doc.id)}`
                                    );
                                    const payload = await res.json().catch(() => ({}));
                                    dataUrl = payload?.document?.dataUrl || null;
                                  } catch {
                                    dataUrl = null;
                                  }
                                }
                                if (!dataUrl) {
                                  showToast(`Unable to load "${doc.fileName || doc.title}". Please try again.`, "error");
                                  return;
                                }
                                const blobUrl = dataUrlToBlobUrl(dataUrl);
                                if (blobUrl) {
                                  const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
                                  if (!opened) {
                                    const link = document.createElement("a");
                                    link.href = blobUrl;
                                    link.download = doc.fileName || doc.title || "document";
                                    link.click();
                                  }
                                } else {
                                  const link = document.createElement("a");
                                  link.href = dataUrl;
                                  link.download = doc.fileName || doc.title || "document";
                                  link.click();
                                }
                              } else if (doc.url && doc.url !== "#") {
                                window.open(doc.url, "_blank", "noopener,noreferrer");
                              } else {
                                showToast(
                                  `Metadata recorded for "${doc.fileName || doc.title}". Files larger than 2 MB store metadata only.`,
                                  "info"
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-extrabold rounded-xl transition cursor-pointer shadow-xs"
                          >
                            <span>View</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-[#FAF2EC] px-6 py-3.5 border-t border-[#EADBD0] flex items-center justify-between shrink-0">
            <span className="text-xs font-mono font-semibold text-slate-600">
              {activeDocs.length} Document{activeDocs.length === 1 ? "" : "s"} Shown
            </span>
            <button
              type="button"
              onClick={() => setDocsModalTeam(null)}
              className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-[#FF5F38] text-white font-bold text-xs transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 2B. EVALUATE INTERNSHIPS (7TH & 8TH SEMESTERS, 2 REVIEWS + REPORT VERIFY)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderEvaluateInternships = () => (
    <div className="space-y-6 animate-fadeIn">
      {!internshipSem ? (
        <>
          {/* Top Banner */}
          <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#FFDAC5] via-[#FFF3EB] to-[#FFECD9] border border-[#FF5F38]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm">
            <div className="flex items-start sm:items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center font-black shrink-0 shadow-md shadow-[#FF5F38]/20">
                <Briefcase className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#FF5F38]" />
                  <span className="text-[#FF5F38] text-[10px] font-black uppercase tracking-wider">
                    Individual Internship Assessment
                  </span>
                </div>
                <h2 className="text-2xl font-black text-[#111827] tracking-tight">
                  Evaluate Student Internships
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 max-w-2xl leading-relaxed">
                  All individual members across your assigned teams (currently <strong>{reviewerInternshipTeams.length} teams · {reviewerInternshipStudents.length} students</strong>) review their Offer Letters, 2 Evaluation Reviews, and Final Internship Project Reports directly with you.
                </p>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-white/85 border border-[#EADBD0] text-xs font-bold text-[#111827] shadow-2xs shrink-0 self-start lg:self-auto">
              {reviewerInternshipTeams.length} Teams · {reviewerInternshipStudents.length} Students
            </div>
          </div>

          {/* 7th Sem & 8th Sem Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {[
              {
                key: "7th",
                badgeNum: "01",
                badgeStyle: "bg-[#FF5F38]/10 text-[#FF5F38]",
                glowBg: "bg-yellow-400/20",
                emoji: "💼",
                title: "7th Semester Internships",
                subtitle: "Offer Verification, Review 1 & 2, Final Report",
                description:
                  "Inspect student company details & offer letters, evaluate Review 1 (125M) & Review 2 (125M), and verify final internship project reports.",
                cta: "Open 7th Sem Internship Evaluation",
                ctaClass: "",
              },
              {
                key: "8th",
                badgeNum: "02",
                badgeStyle: "bg-slate-100 text-slate-600",
                glowBg: "bg-slate-400/10",
                emoji: "🏢",
                title: "8th Semester Internships",
                subtitle: "Final Semester Internship Assessment",
                description:
                  "Evaluate individual 8th semester student internships across your assigned teams — 2 mandatory reviews (250 Marks) and final project report verification.",
                cta: "Open 8th Sem Internship Evaluation",
                ctaClass: "opacity-90 hover:opacity-100",
              },
            ].map((card) => (
              <InternshipEvaluationCard
                key={card.key}
                card={card}
                onSelect={() => {
                  setInternshipSem(card.key);
                  setInternshipReviewPhase(null);
                }}
              />
            ))}
          </div>
        </>
      ) : !internshipReviewPhase ? (
        <div className="space-y-5">
          {/* Compact Breadcrumb & Header matching Projects Review Phases */}
          <div className="space-y-3 pb-3 border-b border-[#EADBD0]">
            <div>
              <button
                type="button"
                onClick={() => {
                  setInternshipSem(null);
                  setInternshipReviewPhase(null);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#FAF2EC] text-slate-700 hover:text-[#FF5F38] border border-[#EADBD0] transition shadow-2xs cursor-pointer font-bold text-xs group"
              >
                <ArrowLeft className="w-4 h-4 text-[#FF5F38] group-hover:-translate-x-0.5 transition-transform" />
                <span>Back to Internship Semesters</span>
              </button>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#FF5F38]/10 text-[#FF5F38]">
                    {internshipSem} Semester
                  </span>
                  <span className="text-xs text-slate-400 font-medium">Internship Evaluation Portal</span>
                </div>
                <h2 className="text-2xl font-black text-[#111827] mt-0.5">
                  {internshipSem} Semester Internship Review Phases
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-full border border-[#EADBD0]">
                {reviewerInternshipTeams.length} Teams · {reviewerInternshipStudents.length} Students · 250 Marks
              </span>
            </div>
          </div>

          {/* 2 Cards: Review 1 and Review 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 w-full max-w-[1600px] mx-auto">
            {[
              {
                phase: 1,
                badgeNum: "01",
                badgeStyle: "bg-orange-100 text-[#FF5F38]",
                topChip: `${reviewerInternshipStudents.length} Students`,
                maxBadge: "Max: 125 Marks",
                glowBg: "bg-[#FF5F38]/15",
                emoji: "📝",
                title: "Review 1 (CIA)",
                subtitle: "Interim Report & Industry Assessment",
                description:
                  "Verify student company details & Offer Letters, review initial internship progress, and grade Review 1 (Interim Report 50M, Industry Assessment 75M).",
                cta: "Click to view students & enter marks",
                ctaClass: "",
              },
              {
                phase: 2,
                badgeNum: "02",
                badgeStyle: "bg-slate-100 text-slate-700",
                topChip: `${reviewerInternshipStudents.length} Students`,
                maxBadge: "Max: 125 Marks",
                glowBg: "bg-blue-500/10",
                emoji: "🎓",
                title: "Review 2 (ESE) & Final Report",
                subtitle: "Internship Final Report & Viva Voce",
                description:
                  "Assess Internship Final Report (75M) & Viva Voce (50M) for 125 Marks total and verify the student’s submitted Final Internship Project Report.",
                cta: "Click to view students & enter marks",
                ctaClass: "",
              },
            ].map((reviewCard) => (
              <InternshipEvaluationCard
                key={reviewCard.phase}
                card={reviewCard}
                onSelect={() => setInternshipReviewPhase(reviewCard.phase)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Bar: Back to Review 1 / 2 Cards */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setInternshipReviewPhase(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FF5F38] hover:text-white text-[#111827] text-xs font-extrabold border border-[#EADBD0] hover:border-[#FF5F38] transition-all cursor-pointer group self-start shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white transition-colors" />
              <span>Back to {internshipSem} Sem Reviews</span>
            </button>
          </div>

          {/* Header + Filters */}
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EADBD0] pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                  {internshipSem} Semester • Review {internshipReviewPhase} Evaluation ({internshipReviewPhase === 1 ? "CIA · 125 Marks" : "ESE · 125 Marks & Final Report"})
                </span>
                <h3 className="text-lg font-black text-[#111827] mt-0.5">
                  {internshipReviewPhase === 1
                    ? `Review 1 — Offer Verification & Scope (${reviewerInternshipStudents.length} Students)`
                    : `Review 2 — Technical Viva & Final Report (${reviewerInternshipStudents.length} Students)`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {internshipReviewPhase === 1
                    ? `Click any student across your ${reviewerInternshipTeams.length} assigned teams to inspect their Offer Letter and enter Review 1 (CIA) marks.`
                    : `Click any student across your ${reviewerInternshipTeams.length} assigned teams to enter Review 2 (ESE) marks and verify their Final Internship Project Report.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={internshipTeamFilter}
                  onChange={(e) => setInternshipTeamFilter(e.target.value)}
                  className="bg-[#FAF2EC] border border-[#EADBD0] rounded-xl px-3 py-2 text-xs font-bold text-[#111827] focus:outline-none focus:border-[#FF5F38]"
                >
                  <option value="ALL">All Assigned Teams ({reviewerInternshipTeams.length})</option>
                  {reviewerInternshipTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.formattedTeamId} ({t.name})
                    </option>
                  ))}
                </select>

                <div className="relative w-60">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, USN, company..."
                    value={internshipSearch}
                    onChange={(e) => setInternshipSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38]"
                  />
                </div>
              </div>
            </div>

            {/* Individual Student Internship Table */}
            <div className="overflow-x-auto rounded-2xl border border-[#EADBD0] bg-white shadow-2xs">
              <table className="w-full min-w-[780px] table-fixed text-left text-xs text-[#111827] border-collapse">
                <thead>
                  {internshipReviewPhase === 1 ? (
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68] select-none">
                      <th className="py-3 px-4 w-[18%]">Student &amp; USN</th>
                      <th className="py-3 px-3 w-[13%]">Mobile Number</th>
                      <th className="py-3 px-3 w-[13%]">Team ID</th>
                      <th className="py-3 px-3 w-[19%]">Company &amp; Offer</th>
                      <th className="py-3 px-3 w-[15%]">Documents</th>
                      <th className="py-3 px-3 w-[11%]">Review 1 (125M)</th>
                      <th className="py-3 px-4 w-[11%] text-right">Action</th>
                    </tr>
                  ) : (
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68] select-none">
                      <th className="py-3 px-4 w-[17%]">Student &amp; USN</th>
                      <th className="py-3 px-3 w-[13%]">Mobile Number</th>
                      <th className="py-3 px-3 w-[12%]">Team ID</th>
                      <th className="py-3 px-3 w-[18%]">Company &amp; R1</th>
                      <th className="py-3 px-3 w-[15%]">Documents</th>
                      <th className="py-3 px-3 w-[14%]">Final Report &amp; R2</th>
                      <th className="py-3 px-4 w-[11%] text-right">Action</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-[#EADBD0]/60">
                  {(() => {
                    const q = internshipSearch.trim().toLowerCase();
                    const filtered = reviewerInternshipStudents
                      .filter((s) => {
                        const matchesTeam = internshipTeamFilter === "ALL" || s.team.id === internshipTeamFilter;
                        const semInfo = s.store[internshipSem];
                        const studentPhone = (semInfo?.mobileNumber || s.phone || "").toLowerCase();
                        const matchesSearch =
                          !q ||
                          s.name.toLowerCase().includes(q) ||
                          s.regNo.toLowerCase().includes(q) ||
                          studentPhone.includes(q) ||
                          s.formattedTeamId.toLowerCase().includes(q) ||
                          (semInfo?.companyName || "").toLowerCase().includes(q);
                        return matchesTeam && matchesSearch;
                      })
                      .sort((a, b) => {
                        const aInfo = a.store[internshipSem];
                        const bInfo = b.store[internshipSem];
                        const aHas = aInfo?.offerLetter || aInfo?.companyName?.trim() ? 1 : 0;
                        const bHas = bInfo?.offerLetter || bInfo?.companyName?.trim() ? 1 : 0;
                        return bHas - aHas;
                      });

                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                            No students match your current filter.
                          </td>
                        </tr>
                      );
                    }

                    return filtered.map((student) => {
                      const semData = student.store[internshipSem];
                      const displayPhone = semData?.mobileNumber || student.phone || "Not provided";
                      return (
                        <tr
                          key={student.key}
                          onClick={() => openInternshipEvalModal(student, internshipSem, internshipReviewPhase)}
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-4 align-top">
                            <div className="font-extrabold text-[#111827] text-xs truncate group-hover:text-[#FF5F38] transition-colors">
                              {semData?.studentName || student.name}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                              {semData?.registerNo || student.regNo}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {student.email}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            {displayPhone !== "Not provided" ? (
                              <a
                                href={`tel:${String(displayPhone).replace(/\s+/g, "")}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#111827] hover:text-emerald-700 transition truncate max-w-full"
                                title={`Call ${displayPhone}`}
                              >
                                <Phone className="w-3 h-3 text-[#FF5F38] shrink-0" />
                                <span className="truncate">{displayPhone}</span>
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">Not provided</span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <span className="inline-block px-2 py-0.5 rounded-lg bg-[#FAF2EC] border border-[#EADBD0] font-bold text-[11px] text-[#111827]">
                              {student.formattedTeamId}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-1 truncate">
                              {student.team.name}
                            </div>
                          </td>

                          {internshipReviewPhase === 1 ? (
                            <>
                              <td className="py-3.5 px-3 align-top">
                                {semData?.companyName ? (
                                  <div className="font-bold text-[#111827] text-xs truncate" title={semData.companyName}>
                                    {semData.companyName}
                                  </div>
                                ) : (
                                  <div className="text-slate-400 italic text-xs">Company not submitted</div>
                                )}
                                {semData?.roleTitle && (
                                  <div className="text-[10px] text-slate-500 truncate mt-0.5" title={semData.roleTitle}>
                                    {semData.roleTitle}
                                  </div>
                                )}
                                {!semData?.offerLetter && (
                                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    Offer Letter Pending
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-3 align-top">
                                {(() => {
                                  const uploadedDocs = getStudentInternshipDocs(semData, 1).filter((d) => d.file);
                                  return (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setInternshipDocsModalStudent({ student, semData, semKey: internshipSem, reviewPhase: 1 });
                                      }}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FAF2EC] hover:bg-[#0B2E26] text-[#111827] hover:text-white border border-[#EADBD0] transition cursor-pointer whitespace-nowrap"
                                    >
                                      <FileText className="w-3 h-3 shrink-0" />
                                      <span>View Documents</span>
                                      {uploadedDocs.length > 0 && (
                                        <span className="px-1.5 py-0.2 rounded-full bg-white text-[#FF5F38] font-black text-[9px]">
                                          {uploadedDocs.length}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })()}
                              </td>

                              <td className="py-3.5 px-3 align-top">
                                {semData?.review1Total !== null && semData?.review1Total !== undefined ? (
                                  <div>
                                    <span className="font-black text-emerald-700 text-xs">
                                      {semData.review1Total} / 125
                                    </span>
                                    <div className="text-[10px] font-bold text-emerald-600">✓ Graded</div>
                                  </div>
                                ) : semData?.review1Completed ? (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    Submitted • Grade
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 font-semibold">Pending</span>
                                )}
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-3.5 px-3 align-top">
                                <div className="font-bold text-[#111827] text-xs truncate">
                                  {semData?.companyName || "Company not submitted"}
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  {!semData?.offerLetter && (
                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                      Offer Pending
                                    </span>
                                  )}

                                  {semData?.review1Total !== null && semData?.review1Total !== undefined ? (
                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      R1: {semData.review1Total} / 125
                                    </span>
                                  ) : (
                                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                                      R1 Pending
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-3 align-top">
                                {(() => {
                                  const uploadedDocs = getStudentInternshipDocs(semData, 2).filter((d) => d.file);
                                  return (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setInternshipDocsModalStudent({ student, semData, semKey: internshipSem, reviewPhase: 2 });
                                      }}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FAF2EC] hover:bg-[#0B2E26] text-[#111827] hover:text-white border border-[#EADBD0] transition cursor-pointer whitespace-nowrap"
                                    >
                                      <FileText className="w-3 h-3 shrink-0" />
                                      <span>View Documents</span>
                                      {uploadedDocs.length > 0 && (
                                        <span className="px-1.5 py-0.2 rounded-full bg-white text-[#FF5F38] font-black text-[9px]">
                                          {uploadedDocs.length}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })()}
                              </td>

                              <td className="py-3.5 px-3 align-top space-y-1">
                                {semData?.finalReportVerified ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    ✓ Report Verified
                                  </span>
                                ) : semData?.finalReportSubmitted ? (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    Report Ready
                                  </span>
                                ) : (
                                  <div className="text-[10px] text-slate-400 font-semibold">Report Pending</div>
                                )}
                                {semData?.review2Total !== null && semData?.review2Total !== undefined ? (
                                  <div>
                                    <span className="font-black text-emerald-700 text-xs">
                                      {semData.review2Total} / 125
                                    </span>
                                    <div className="text-[10px] font-bold text-emerald-600">✓ Graded</div>
                                  </div>
                                ) : semData?.review2Completed ? (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    Submitted • Grade
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 font-semibold">Pending</span>
                                )}
                              </td>
                            </>
                          )}

                          <td className="py-3.5 px-4 align-top text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openInternshipEvalModal(student, internshipSem, internshipReviewPhase);
                              }}
                              className="px-3 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-[11px] font-bold rounded-xl shadow-2xs transition cursor-pointer whitespace-nowrap"
                            >
                              Review {internshipReviewPhase} →
                            </button>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 2C. MODAL: EVALUATE INDIVIDUAL STUDENT INTERNSHIP
  // ═══════════════════════════════════════════════════════════════════════════
  const renderEvaluateInternshipModal = () => {
    if (!evaluatingInternship) return null;
    const { student, sem, phase } = evaluatingInternship;
    const activePhase = phase || 1;
    const semData = student.store[sem];
    const isR1 = activePhase === 1;
    const criteria = isR1 ? INTERNSHIP_REVIEW1_CRITERIA : INTERNSHIP_REVIEW2_CRITERIA;
    const evalForm = isR1 ? r1EvalForm : r2EvalForm;
    const setEvalForm = isR1 ? setR1EvalForm : setR2EvalForm;
    const phaseTotal = criteria.reduce((sum, c) => sum + (Number(evalForm[c.key]) || 0), 0);
    const existingTotal = isR1 ? semData?.review1Total : semData?.review2Total;

    return (
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) setEvaluatingInternship(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      >
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-[#EADBD0] overflow-hidden animate-fadeIn">
          {/* Compact Modal Header */}
          <div className="bg-[#FAF2EC] px-6 py-4 flex items-center justify-between gap-3 border-b border-[#EADBD0]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF5F38]/15 text-[#FF5F38]">
                  {sem} Semester Internship
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#EADBD0] text-[#111827]">
                  {student.formattedTeamId}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0B2E26] text-white">
                  Review {activePhase} ({isR1 ? "CIA" : "ESE"})
                </span>
              </div>
              <h3 className="text-lg font-black text-[#111827] truncate">
                {semData?.studentName || student.name} — Review {activePhase} Evaluation
              </h3>
              <p className="text-xs text-slate-500 font-medium truncate">
                {semData?.registerNo || student.regNo}
                {semData?.companyName ? ` • ${semData.companyName}` : ""}
                {semData?.roleTitle ? ` (${semData.roleTitle})` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEvaluatingInternship(null)}
              className="bg-white hover:bg-slate-100 p-2 rounded-xl border border-[#EADBD0] text-slate-500 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {/* Simple & Clean Table Evaluation (Exact Match to Projects Modal) */}
            <div className="overflow-x-auto rounded-2xl border border-[#EADBD0] bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-xs font-bold text-[#334E68]">
                    <th className="py-3.5 px-5 w-[32%]">Student</th>
                    {criteria.map((c) => (
                      <th key={c.key} className="py-3.5 px-4 text-center w-[24%]">
                        <div className="text-[#111827] font-bold">{c.title}</div>
                        <div className="text-[11px] font-semibold text-slate-500 mt-0.5">(Max {c.maxMarks})</div>
                      </th>
                    ))}
                    <th className="py-3.5 px-5 text-center w-[20%] bg-[#FFF8F4] border-l border-[#EADBD0]">
                      <div className="text-[#111827] font-bold">Total</div>
                      <div className="text-[11px] font-bold text-[#FF5F38] mt-0.5">(/ 125)</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-white">
                    <td className="py-4 px-5 align-middle">
                      <div className="font-bold text-[#111827] text-sm">
                        {semData?.studentName || student.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {semData?.registerNo || student.regNo}
                      </div>
                    </td>

                    {criteria.map((c) => (
                      <td key={c.key} className="py-4 px-4 align-middle text-center">
                        <input
                          type="number"
                          min={0}
                          max={c.maxMarks}
                          value={evalForm[c.key]}
                          onChange={(e) =>
                            setEvalForm((prev) => ({
                              ...prev,
                              [c.key]: Math.min(c.maxMarks, Math.max(0, Number(e.target.value) || 0)),
                            }))
                          }
                          className="w-20 px-3 py-2 rounded-xl bg-white border border-[#EADBD0] focus:border-[#FF5F38] focus:outline-none text-center font-bold text-sm text-[#111827]"
                        />
                      </td>
                    ))}

                    <td className="py-4 px-5 align-middle text-center bg-[#FFF8F4]/50 border-l border-[#EADBD0]">
                      <span className="text-sm font-black text-[#FF5F38]">{phaseTotal}</span>
                      <span className="text-xs font-bold text-slate-400"> / 125</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Compact Final Report Verification row for Review 2 */}
            {!isR1 && semData?.finalReportFile && (
              <div className="px-4 py-3 rounded-2xl bg-[#FAF2EC]/70 border border-[#EADBD0] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-[#111827]">Final Report Verification: </span>
                  <span className="text-slate-600">{semData.reportTitle || semData.finalReportFile.name}</span>
                </div>
                <button
                  type="button"
                  onClick={handleVerifyInternshipReport}
                  disabled={semData.finalReportVerified}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition shrink-0 ${
                    semData.finalReportVerified
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  }`}
                >
                  {semData.finalReportVerified ? "✓ Report Verified" : "Verify Final Report"}
                </button>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setEvaluatingInternship(null)}
              className="px-4 py-2 rounded-xl border border-[#EADBD0] bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSaveInternshipReview(activePhase)}
              className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-extrabold rounded-xl shadow-xs transition cursor-pointer"
            >
              {existingTotal !== null && existingTotal !== undefined
                ? `Update Review ${activePhase} Marks (${phaseTotal} / 125)`
                : `Submit & Finalize Marks (${phaseTotal} / 125)`}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 2D. MODAL: OFFER LETTER & REPORT DOCUMENT VIEWER
  // ═══════════════════════════════════════════════════════════════════════════
  const renderInternshipDocViewerModal = () => {
    if (!previewingInternshipDoc) return null;
    const { title, file, blobUrl, studentName, regNo, companyName, roleTitle, workMode, startDate, endDate, industryMentor } =
      previewingInternshipDoc;
    const lowerName = (file?.name || "").toLowerCase();
    const mime = (file?.mimeType || "").toLowerCase();
    const isPdf = mime.includes("pdf") || lowerName.endsWith(".pdf");
    const isImage = mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(lowerName);

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
        <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden border border-[#EADBD0] flex flex-col animate-fadeIn">
          {/* Viewer Header */}
          <div className="bg-[#FAF2EC] px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#EADBD0]">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                {title} • {studentName} {regNo ? `(${regNo})` : ""}
              </span>
              <h3 className="text-base font-black text-[#111827] truncate">{file?.name}</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                {file?.size} • Uploaded {file?.uploadedAt} • {companyName}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {blobUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => window.open(blobUrl, "_blank", "noopener,noreferrer")}
                    className="px-3.5 py-2 rounded-xl bg-[#0B2E26] hover:bg-[#FF5F38] text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={blobUrl}
                    download={file?.name || "document"}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF2EC] text-[#111827] border border-[#EADBD0] text-xs font-bold transition"
                  >
                    Download
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={closeInternshipDocument}
                className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Viewer Body */}
          <div className="p-5 overflow-y-auto flex-1 bg-[#FAF2EC]/40 space-y-4">
            {blobUrl ? (
              isPdf ? (
                <iframe
                  src={blobUrl}
                  title={file?.name || title}
                  className="w-full h-[65vh] rounded-2xl border border-[#EADBD0] bg-white"
                />
              ) : isImage ? (
                <div className="flex justify-center bg-white rounded-2xl border border-[#EADBD0] p-4">
                  <img
                    src={blobUrl}
                    alt={file?.name || title}
                    className="max-h-[65vh] w-auto object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-white border border-[#EADBD0] text-center space-y-3">
                  <FileText className="w-10 h-10 text-[#FF5F38] mx-auto" />
                  <div className="text-sm font-black text-[#111827]">{file?.name}</div>
                  <p className="text-xs text-slate-500">
                    This file format cannot be previewed inline. Use <strong>Download</strong> or <strong>Open in New Tab</strong> above to open it.
                  </p>
                </div>
              )
            ) : (
              <div className="p-6 rounded-2xl bg-white border border-[#EADBD0] space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-[#111827]">
                      Document Preview Not Cached Yet
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      <strong>{file?.name}</strong> ({file?.size}) was attached before inline file caching was enabled (or exceeded 3 MB). Ask the student to click <strong>Replace File</strong> once in their Student Internships page to make the document viewable directly here.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF2EC]/60 border border-[#EADBD0] text-xs">
                  <div><span className="text-slate-500">Student:</span> <strong className="text-[#111827]">{studentName}</strong></div>
                  <div><span className="text-slate-500">Company:</span> <strong className="text-[#111827]">{companyName}</strong></div>
                  <div><span className="text-slate-500">Role:</span> <strong className="text-[#111827]">{roleTitle}</strong></div>
                  <div><span className="text-slate-500">Work Mode:</span> <strong className="text-[#111827]">{workMode}</strong></div>
                  <div><span className="text-slate-500">Duration:</span> <strong className="text-[#111827]">{startDate || "—"} to {endDate || "—"}</strong></div>
                  <div><span className="text-slate-500">Supervisor:</span> <strong className="text-[#111827]">{industryMentor || "—"}</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderInternshipDocsModal = () => {
    if (!internshipDocsModalStudent) return null;
    const { student, semData, semKey, reviewPhase } = internshipDocsModalStudent;
    const effectiveReview = reviewPhase === 2 ? 2 : 1;
    const phaseLabel = effectiveReview === 2 ? "Review 2 (ESE)" : "Review 1 (CIA)";
    const scopedDocs = getStudentInternshipDocs(semData, effectiveReview);
    const uploadedDocs = scopedDocs.filter((d) => d.file);

    return (
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) setInternshipDocsModalStudent(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-fadeIn"
      >
        <div className="bg-white w-full max-w-4xl max-h-[88vh] rounded-3xl shadow-2xl border border-[#EADBD0] flex flex-col overflow-hidden">
          <div className="bg-[#FAF2EC] px-6 py-4 border-b border-[#EADBD0] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs shrink-0">
                <FileText className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                    {semKey} Sem • {phaseLabel} Documents
                  </span>
                  <span className="text-xs font-mono font-extrabold text-[#111827] bg-white px-2 py-0.5 rounded border border-[#EADBD0] whitespace-nowrap">
                    {student.formattedTeamId}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-[#111827] mt-0.5 truncate">
                  {semData?.studentName || student.name}
                  {semData?.companyName ? ` — ${semData.companyName}` : ""}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInternshipDocsModalStudent(null)}
              className="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-[#EADBD0] hover:border-rose-200 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
            {uploadedDocs.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 py-14 bg-[#FAF2EC]/40 rounded-2xl border-2 border-dashed border-[#EADBD0] p-8 text-center">
                <FileText className="w-11 h-11 mb-3 text-slate-300" />
                <p className="text-sm font-black text-slate-600">
                  No Documents Uploaded for {phaseLabel} Yet
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-md">
                  Offer letter and {phaseLabel} submissions uploaded by the student will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="border border-[#EADBD0] rounded-2xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full table-fixed text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-slate-600">
                      <th className="py-3 px-4 w-[44%]">Document</th>
                      <th className="py-3 px-3 w-[22%]">Type</th>
                      <th className="py-3 px-3 w-[16%]">Uploaded</th>
                      <th className="py-3 px-4 w-[18%] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADBD0]/70">
                    {uploadedDocs.map((doc) => (
                      <tr key={doc.key} className="hover:bg-[#FAF2EC]/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#111827] truncate" title={doc.file.name}>
                            {doc.file.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {doc.file.size || "Uploaded"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-[10px] font-bold bg-[#0B2E26] text-white px-2.5 py-1 rounded-lg">
                            {doc.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-mono text-slate-600 font-semibold">
                          {doc.file.uploadedAt || "—"}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={() => openInternshipDocument(doc.label, doc.file, student, semData)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold transition cursor-pointer shadow-xs"
                          >
                            <span>View</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-slate-500">
                {uploadedDocs.length} Document{uploadedDocs.length === 1 ? "" : "s"} Shown
              </span>
              <button
                type="button"
                onClick={() => setInternshipDocsModalStudent(null)}
                className="px-5 py-2 rounded-xl bg-[#0B2E26] hover:bg-[#071f1a] text-white text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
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
      {activeTab === "internships" && renderEvaluateInternships()}
      {activeTab === "profile" && renderProfile()}
      {diaryModalTeam && renderProjectDiaryModal()}
      {docsModalTeam && renderProjectDocsModal()}
      {internshipDocsModalStudent && renderInternshipDocsModal()}
      {evaluatingInternship && renderEvaluateInternshipModal()}
      {previewingInternshipDoc && renderInternshipDocViewerModal()}
    </div>
  );
}
