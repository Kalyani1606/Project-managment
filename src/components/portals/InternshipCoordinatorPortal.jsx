"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "../../context/AppContext";
import { useNotification } from "../../context/NotificationContext";
import { MAX_MENTOR_TEAMS } from "@/lib/teamCode";
import {
  INTERNSHIP_REVIEW1_CRITERIA,
  INTERNSHIP_REVIEW2_CRITERIA,
  loadStudentInternshipStore,
  saveStudentInternshipStore,
} from "@/lib/internshipStore";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ShieldCheck,
  Users,
  UserCheck,
  Lock,
  BarChart3,
  BookOpen,
  Clock,
  Check,
  Megaphone,
  Mail,
  Send,
  Eye,
  Paperclip,
  UploadCloud,
  FileText,
  X,
  Table,
  LayoutGrid,
  Phone,
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  AlertCircle,
  CheckCircle2,
  BellRing,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  UserPlus,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  MessageSquareQuote,
  Pencil,
  Building2,
  Briefcase,
  FileCheck2,
  Hash,
  Save,
} from "lucide-react";

const SEEDED_INTERNSHIP_COHORT = [
  {
    id: "INT-701",
    internCode: "INT-2026-701",
    studentName: "Kalyani",
    registerNo: "24BTCE186",
    email: "24btice186@gcu.edu.in",
    phone: "+91 98765 43210",
    semester: "7th",
    semesterLabel: "7th Semester",
    companyName: "Infosys Springboard Engineering",
    roleTitle: "Full Stack Software Intern",
    workMode: "Hybrid",
    startDate: "2026-06-15",
    endDate: "2026-09-30",
    industryMentor: "Raghavendra Kulkarni (Tech Lead)",
    offerLetter: { name: "Kalyani_Infosys_OfferLetter.pdf", size: "412 KB", uploadedAt: "10 Jun 2026" },
    offerVerified: true,
    mentorId: "MENTOR-02",
    mentorName: "Prof. Kalyani",
    mentorEmail: "kalyanivilas990@gcu.edu.in",
    review1Scores: { scope: 14, onboarding: 14, presentation: 18 },
    review1Total: 46,
    review1Completed: true,
    review1Notes: "Completed enterprise microservice onboarding and REST API security integration.",
    review1MentorRemarks: "Well-structured onboarding report and clean sprint logs.",
    review2Scores: { implementation: 18, industryFeedback: 14, viva: 14 },
    review2Total: 46,
    review2Completed: true,
    review2Notes: "Delivered production analytics dashboard module and passed QA review.",
    review2MentorRemarks: "Strong industry mentor feedback and crisp viva demonstration.",
    reportTitle: "Enterprise Analytics Dashboard & Microservice Telemetry",
    reportSummary: "Built real-time metrics ingestion and role-based dashboard workflows during 14-week internship.",
    finalReportFile: { name: "Kalyani_7thSem_Internship_Report.pdf", size: "2.1 MB", uploadedAt: "28 Sep 2026" },
    finalReportSubmitted: true,
    finalReportVerified: true,
  },
  {
    id: "INT-702",
    internCode: "INT-2026-702",
    studentName: "Priya Patel",
    registerNo: "1MS21CS045",
    email: "priya.patel@engg.college.edu",
    phone: "+91 97410 65839",
    semester: "7th",
    semesterLabel: "7th Semester",
    companyName: "Bosch Global Software Technologies",
    roleTitle: "Computer Vision Intern",
    workMode: "Onsite",
    startDate: "2026-06-10",
    endDate: "2026-09-25",
    industryMentor: "Sandeep Deshmukh (Principal AI Engineer)",
    offerLetter: { name: "Priya_Bosch_Internship_Offer.pdf", size: "528 KB", uploadedAt: "08 Jun 2026" },
    offerVerified: true,
    mentorId: "MENTOR-01",
    mentorName: "Dr. Aris Thorne",
    mentorEmail: "dr.aris@engg.college.edu",
    review1Scores: { scope: 15, onboarding: 14, presentation: 19 },
    review1Total: 48,
    review1Completed: true,
    review1Notes: "Configured edge inference pipeline for automated optical inspection.",
    review1MentorRemarks: "Excellent domain understanding and dataset calibration.",
    review2Scores: { implementation: 19, industryFeedback: 14, viva: 14 },
    review2Total: 47,
    review2Completed: true,
    review2Notes: "Achieved 96.2% defect precision on Bosch test bench.",
    review2MentorRemarks: "Industry mentor commended deployment speed.",
    reportTitle: "Edge Vision Pipeline for Automotive PCB Defect Inspection",
    reportSummary: "Designed quantized YOLOv8 inference models optimized for industrial camera rigs.",
    finalReportFile: { name: "Priya_Bosch_Final_Report.pdf", size: "3.4 MB", uploadedAt: "24 Sep 2026" },
    finalReportSubmitted: true,
    finalReportVerified: false,
  },
  {
    id: "INT-703",
    internCode: "INT-2026-703",
    studentName: "Aman Verma",
    registerNo: "1MS21CS012",
    email: "aman.verma@engg.college.edu",
    phone: "+91 98450 99821",
    semester: "7th",
    semesterLabel: "7th Semester",
    companyName: "Razorpay Fintech Labs",
    roleTitle: "Backend Engineering Intern",
    workMode: "Hybrid",
    startDate: "2026-07-01",
    endDate: "2026-10-15",
    industryMentor: "Anirudh Menon (Staff Engineer)",
    offerLetter: { name: "Aman_Razorpay_Offer.pdf", size: "390 KB", uploadedAt: "25 Jun 2026" },
    offerVerified: true,
    mentorId: "MENTOR-03",
    mentorName: "Prof. Sunita Menon",
    mentorEmail: "prof.sunita@engg.college.edu",
    review1Scores: { scope: 13, onboarding: 13, presentation: 17 },
    review1Total: 43,
    review1Completed: true,
    review1Notes: "Integrated idempotent webhook retry handlers in Go.",
    review1MentorRemarks: "Good progress on distributed queue tracing.",
    review2Scores: { implementation: 0, industryFeedback: 0, viva: 0 },
    review2Total: null,
    review2Completed: false,
    review2Notes: "",
    review2MentorRemarks: "",
    reportTitle: "",
    reportSummary: "",
    finalReportFile: null,
    finalReportSubmitted: false,
    finalReportVerified: false,
  },
  {
    id: "INT-704",
    internCode: "INT-2026-704",
    studentName: "Sneha Rao",
    registerNo: "1MS21CS099",
    email: "sneha.rao@engg.college.edu",
    phone: "+91 99001 54322",
    semester: "7th",
    semesterLabel: "7th Semester",
    companyName: "Texas Instruments India",
    roleTitle: "Embedded Firmware Intern",
    workMode: "Onsite",
    startDate: "2026-07-05",
    endDate: "2026-10-20",
    industryMentor: "Nikhil Joshi (Embedded Architect)",
    offerLetter: { name: "Sneha_TI_OfferLetter.pdf", size: "445 KB", uploadedAt: "01 Jul 2026" },
    offerVerified: false,
    mentorId: "MENTOR-04",
    mentorName: "Dr. Rajesh Iyer",
    mentorEmail: "dr.rajesh@engg.college.edu",
    review1Scores: { scope: 0, onboarding: 0, presentation: 0 },
    review1Total: null,
    review1Completed: false,
    review1Notes: "",
    review1MentorRemarks: "",
    review2Scores: { implementation: 0, industryFeedback: 0, viva: 0 },
    review2Total: null,
    review2Completed: false,
    review2Notes: "",
    review2MentorRemarks: "",
    reportTitle: "",
    reportSummary: "",
    finalReportFile: null,
    finalReportSubmitted: false,
    finalReportVerified: false,
  },
  {
    id: "INT-801",
    internCode: "INT-2026-801",
    studentName: "Kalyani",
    registerNo: "24BTCE186",
    email: "24btice186@gcu.edu.in",
    phone: "+91 98765 43210",
    semester: "8th",
    semesterLabel: "8th Semester",
    companyName: "Microsoft Research & Cloud India",
    roleTitle: "Cloud & AI Engineering Intern",
    workMode: "Hybrid",
    startDate: "2026-01-12",
    endDate: "2026-05-20",
    industryMentor: "Vikramaditya Rao (Senior Applied Scientist)",
    offerLetter: { name: "Kalyani_Microsoft_8thSem_Offer.pdf", size: "610 KB", uploadedAt: "05 Jan 2026" },
    offerVerified: true,
    mentorId: "MENTOR-06",
    mentorName: "Dr. Marcus Sterling",
    mentorEmail: "coordinator@college.edu",
    review1Scores: { scope: 15, onboarding: 15, presentation: 19 },
    review1Total: 49,
    review1Completed: true,
    review1Notes: "Completed Kubernetes telemetry collector onboarding & architecture proposal.",
    review1MentorRemarks: "Exemplary problem scoping and weekly logs.",
    review2Scores: { implementation: 19, industryFeedback: 15, viva: 14 },
    review2Total: 48,
    review2Completed: true,
    review2Notes: "Deployed multi-cluster autoscaling predictor with 99.4% SLA compliance.",
    review2MentorRemarks: "Top-tier industry mentor evaluation and viva performance.",
    reportTitle: "Predictive Multi-Cluster Cloud Autoscaling with Telemetry Pipelines",
    reportSummary: "Production Kubernetes workload forecasting module deployed during 8th semester internship.",
    finalReportFile: { name: "Kalyani_8thSem_Final_Internship_Report.pdf", size: "4.2 MB", uploadedAt: "18 May 2026" },
    finalReportSubmitted: true,
    finalReportVerified: true,
  },
  {
    id: "INT-802",
    internCode: "INT-2026-802",
    studentName: "Rahul Sharma",
    registerNo: "1MS21CS078",
    email: "rahul.sharma@engg.college.edu",
    phone: "+91 98860 12944",
    semester: "8th",
    semesterLabel: "8th Semester",
    companyName: "Atlassian Engineering India",
    roleTitle: "Platform Infrastructure Intern",
    workMode: "Remote",
    startDate: "2026-01-15",
    endDate: "2026-05-30",
    industryMentor: "Meenakshi Iyer (Engineering Manager)",
    offerLetter: { name: "Rahul_Atlassian_Offer.pdf", size: "470 KB", uploadedAt: "10 Jan 2026" },
    offerVerified: true,
    mentorId: "MENTOR-03",
    mentorName: "Prof. Sunita Menon",
    mentorEmail: "prof.sunita@engg.college.edu",
    review1Scores: { scope: 14, onboarding: 14, presentation: 18 },
    review1Total: 46,
    review1Completed: true,
    review1Notes: "Automated CI canary rollback pipelines across staging clusters.",
    review1MentorRemarks: "Solid engineering rigor in system study.",
    review2Scores: { implementation: 18, industryFeedback: 14, viva: 14 },
    review2Total: 46,
    review2Completed: true,
    review2Notes: "Reduced deployment recovery latency by 38%.",
    review2MentorRemarks: "Ready for final report archival.",
    reportTitle: "Automated Canary Release & Rollback Orchestration Engine",
    reportSummary: "Designed zero-downtime deployment pipelines with real-time error-budget triggers.",
    finalReportFile: { name: "Rahul_Atlassian_Internship_Report.pdf", size: "2.8 MB", uploadedAt: "25 May 2026" },
    finalReportSubmitted: true,
    finalReportVerified: false,
  },
  {
    id: "INT-803",
    internCode: "INT-2026-803",
    studentName: "Kiran Kumar",
    registerNo: "1MS21IS034",
    email: "kiran.kumar@engg.college.edu",
    phone: "+91 98451 22341",
    semester: "8th",
    semesterLabel: "8th Semester",
    companyName: "Palo Alto Networks India",
    roleTitle: "Security Operations Intern",
    workMode: "Onsite",
    startDate: "2026-01-20",
    endDate: "2026-06-05",
    industryMentor: "Karthik Subramanian (Lead Security Architect)",
    offerLetter: { name: "Kiran_PaloAlto_Offer.pdf", size: "505 KB", uploadedAt: "14 Jan 2026" },
    offerVerified: true,
    mentorId: "MENTOR-05",
    mentorName: "Prof. Devika Nair",
    mentorEmail: "prof.devika@engg.college.edu",
    review1Scores: { scope: 14, onboarding: 13, presentation: 18 },
    review1Total: 45,
    review1Completed: true,
    review1Notes: "Mapped SOC SIEM alert correlation rules and threat hunting playbooks.",
    review1MentorRemarks: "Thorough threat model documentation.",
    review2Scores: { implementation: 18, industryFeedback: 14, viva: 13 },
    review2Total: 45,
    review2Completed: true,
    review2Notes: "Implemented automated phishing IOC triage scripts.",
    review2MentorRemarks: "Strong defense during final viva.",
    reportTitle: "Automated Threat IOC Triage & SIEM Alert Enrichment",
    reportSummary: "Built SOAR enrichment playbooks lowering false-positive analyst triage overhead.",
    finalReportFile: null,
    finalReportSubmitted: false,
    finalReportVerified: false,
  },
];

const INITIAL_INTERNSHIP_DOUBTS = [
  {
    id: "INT-QRY-101",
    studentName: "Kalyani",
    studentRegNo: "24BTCE186",
    studentEmail: "24btice186@gcu.edu.in",
    studentPhone: "+91 98765 43210",
    teamName: "7th Sem • Infosys Springboard",
    semester: "7th Semester",
    category: "Offer Letter & NOC",
    subject: "NOC endorsement needed for Hybrid internship schedule",
    message:
      "Hello Coordinator, my company HR requested a signed college No Objection Certificate (NOC) confirming my 7th semester hybrid internship dates from June 15 to September 30. Can we upload the scanned NOC alongside the offer letter?",
    status: "PENDING",
    createdAt: "2026-09-12T10:15:00.000Z",
    replies: [],
  },
  {
    id: "INT-QRY-102",
    studentName: "Aman Verma",
    studentRegNo: "1MS21CS012",
    studentEmail: "aman.verma@engg.college.edu",
    studentPhone: "+91 98450 99821",
    teamName: "7th Sem • Razorpay Fintech Labs",
    semester: "7th Semester",
    category: "Review 2 (ESE)",
    subject: "Industry mentor feedback form format for Review 2",
    message:
      "Will my industry mentor at Razorpay receive an automated email link for the 15-mark Industry Mentor Feedback component in Review 2, or should I upload a signed PDF appraisal sheet?",
    status: "PENDING",
    createdAt: "2026-09-14T14:40:00.000Z",
    replies: [],
  },
  {
    id: "INT-QRY-103",
    studentName: "Rahul Sharma",
    studentRegNo: "1MS21CS078",
    studentEmail: "rahul.sharma@engg.college.edu",
    studentPhone: "+91 98860 12944",
    teamName: "8th Sem • Atlassian Engineering",
    semester: "8th Semester",
    category: "Final Internship Report",
    subject: "NDA redaction guidelines for 8th semester internship report",
    message:
      "Since our internal Atlassian deployment configs are under NDA, can we include sanitized architecture diagrams and anonymized latency benchmarks in the Final Internship Project Report?",
    status: "RESOLVED",
    createdAt: "2026-09-05T09:20:00.000Z",
    replies: [
      {
        id: "INT-REP-201",
        responderName: "Dr. Ananya Sharma",
        responderRole: "Internship Coordinator",
        message:
          "Yes, please redact proprietary endpoints, credentials, and internal identifiers. Use abstracted architecture blocks and percentage performance deltas—this is fully compliant with university NDA norms.",
        createdAt: "2026-09-05T13:05:00.000Z",
      },
    ],
  },
];

/**
 * @param {{ initialTab?: string }} [props]
 */
export default function InternshipCoordinatorPortal({ initialTab = undefined } = {}) {
  const { user } = useAuth();
  const { data, publishNotice } = useApp();
  const { showToast } = useNotification();
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get("tab");
  const semParam = searchParams.get("sem");
  const [activeTab, setActiveTab] = useState(initialTab || tabParam || "dashboard");

  useEffect(() => {
    setActiveTab(initialTab || tabParam || "dashboard");
  }, [initialTab, tabParam]);

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === "dashboard") {
      router.push("/internship-coordinator?tab=dashboard");
    } else {
      router.push(`/internship-coordinator?tab=${tabKey}`);
    }
  };

  // Live sync tick for internshipStore (shared with Student Portal /student/internships & Mentor Portal)
  const [internshipSyncTick, setInternshipSyncTick] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const bump = () => setInternshipSyncTick((t) => t + 1);
    const onVis = () => {
      if (document.visibilityState === "visible") bump();
    };
    window.addEventListener("storage", bump);
    window.addEventListener("nexus-internship-updated", bump);
    window.addEventListener("focus", bump);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("storage", bump);
      window.removeEventListener("nexus-internship-updated", bump);
      window.removeEventListener("focus", bump);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Local overrides for faculty mentor allocations & verification actions inside Internship Coordinator
  const [internOverrides, setInternOverrides] = useState({});

  // Merge seeded cohort with live localStorage student internship entries + coordinator overrides
  const internshipRecords = useMemo(() => {
    return SEEDED_INTERNSHIP_COHORT.map((rec) => {
      const liveStore =
        typeof window !== "undefined"
          ? loadStudentInternshipStore(rec.email, rec.studentName, rec.registerNo)
          : null;
      const liveSem = liveStore ? liveStore[rec.semester] : null;
      const hasLiveDetails = Boolean(
        liveSem &&
          (liveSem.companyName?.trim() ||
            liveSem.offerLetter ||
            liveSem.review1Completed ||
            liveSem.review2Completed ||
            liveSem.finalReportSubmitted)
      );

      const merged = hasLiveDetails
        ? {
            ...rec,
            studentName: liveSem.studentName || rec.studentName,
            registerNo: liveSem.registerNo || rec.registerNo,
            companyName: liveSem.companyName || rec.companyName,
            roleTitle: liveSem.roleTitle || rec.roleTitle,
            workMode: liveSem.workMode || rec.workMode,
            startDate: liveSem.startDate || rec.startDate,
            endDate: liveSem.endDate || rec.endDate,
            industryMentor: liveSem.industryMentor || rec.industryMentor,
            offerLetter: liveSem.offerLetter || rec.offerLetter,
            review1Notes: liveSem.review1Notes || rec.review1Notes,
            review1Completed: liveSem.review1Completed || rec.review1Completed,
            review1Scores: liveSem.review1Total !== null ? liveSem.review1Scores : rec.review1Scores,
            review1Total: liveSem.review1Total !== null ? liveSem.review1Total : rec.review1Total,
            review1MentorRemarks: liveSem.review1MentorRemarks || rec.review1MentorRemarks,
            review2Notes: liveSem.review2Notes || rec.review2Notes,
            review2Completed: liveSem.review2Completed || rec.review2Completed,
            review2Scores: liveSem.review2Total !== null ? liveSem.review2Scores : rec.review2Scores,
            review2Total: liveSem.review2Total !== null ? liveSem.review2Total : rec.review2Total,
            review2MentorRemarks: liveSem.review2MentorRemarks || rec.review2MentorRemarks,
            reportTitle: liveSem.reportTitle || rec.reportTitle,
            reportSummary: liveSem.reportSummary || rec.reportSummary,
            finalReportFile: liveSem.finalReportFile || rec.finalReportFile,
            finalReportSubmitted: liveSem.finalReportSubmitted || rec.finalReportSubmitted,
            finalReportVerified: liveSem.finalReportVerified || rec.finalReportVerified,
          }
        : rec;

      const ov = internOverrides[rec.id] || {};
      return { ...merged, ...ov };
    });
  }, [internshipSyncTick, internOverrides]);

  // Derived Cohort Statistics
  const sem7Interns = useMemo(() => internshipRecords.filter((r) => r.semester === "7th"), [internshipRecords]);
  const sem8Interns = useMemo(() => internshipRecords.filter((r) => r.semester === "8th"), [internshipRecords]);

  // Section 2: Interns Directory Search & Filters
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedSemFilter, setSelectedSemFilter] = useState("ALL");
  const [selectedInternModal, setSelectedInternModal] = useState(null);
  const [teamViewMode, setTeamViewMode] = useState("table");

  const filteredInterns = useMemo(() => {
    let targetSem = selectedSemFilter;
    if (activeTab === "sem7") targetSem = "7th";
    else if (activeTab === "sem8") targetSem = "8th";

    const q = studentSearch.trim().toLowerCase();
    return internshipRecords.filter((item) => {
      const matchesSem =
        targetSem === "ALL" ||
        item.semester === targetSem ||
        item.semesterLabel.toLowerCase().includes(targetSem.toLowerCase());
      const matchesQuery =
        !q ||
        item.studentName.toLowerCase().includes(q) ||
        item.registerNo.toLowerCase().includes(q) ||
        item.internCode.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.roleTitle.toLowerCase().includes(q) ||
        item.workMode.toLowerCase().includes(q) ||
        (item.mentorName && item.mentorName.toLowerCase().includes(q)) ||
        (item.industryMentor && item.industryMentor.toLowerCase().includes(q));
      return matchesSem && matchesQuery;
    });
  }, [internshipRecords, selectedSemFilter, activeTab, studentSearch]);

  // Verify Offer Letter or Final Report from modal
  const handleToggleOfferVerified = (intern) => {
    if (!intern.offerLetter) {
      showToast("Student has not uploaded an offer letter yet.", "warning");
      return;
    }
    const nextVal = !intern.offerVerified;
    setInternOverrides((prev) => ({
      ...prev,
      [intern.id]: { ...(prev[intern.id] || {}), offerVerified: nextVal },
    }));
    setSelectedInternModal((prev) => (prev && prev.id === intern.id ? { ...prev, offerVerified: nextVal } : prev));
    showToast(
      nextVal
        ? `Offer letter verified for ${intern.studentName} (${intern.companyName}).`
        : `Offer verification reverted for ${intern.studentName}.`,
      nextVal ? "success" : "info"
    );
  };

  const handleVerifyFinalInternshipReport = (intern) => {
    if (!intern.finalReportFile) {
      showToast("Final internship report file is not uploaded yet.", "warning");
      return;
    }
    const store = loadStudentInternshipStore(intern.email, intern.studentName, intern.registerNo);
    store[intern.semester] = {
      ...store[intern.semester],
      finalReportVerified: true,
      finalReportSubmitted: true,
    };
    saveStudentInternshipStore(intern.email, store);
    setInternOverrides((prev) => ({
      ...prev,
      [intern.id]: { ...(prev[intern.id] || {}), finalReportVerified: true, finalReportSubmitted: true },
    }));
    setSelectedInternModal((prev) =>
      prev && prev.id === intern.id ? { ...prev, finalReportVerified: true, finalReportSubmitted: true } : prev
    );
    setInternshipSyncTick((t) => t + 1);
    showToast(`Verified ${intern.studentName}'s ${intern.semesterLabel} Internship Report!`, "success");
  };

  // Section 3: Faculty Mentor Allocation Panel
  const [assignMentorModalIntern, setAssignMentorModalIntern] = useState(null);
  const [selectedMentorIdToAssign, setSelectedMentorIdToAssign] = useState("");
  const [mentorSearch, setMentorSearch] = useState("");
  const [mentorSemFilter, setMentorSemFilter] = useState("ALL");
  const [mentorStatusFilter, setMentorStatusFilter] = useState("ALL");
  const [mentorSubTab, setMentorSubTab] = useState("interns");

  const getMentorInternCount = (mentor, excludeIntern = null) => {
    if (!mentor) return 0;
    const mName = mentor.name?.trim().toLowerCase();
    return internshipRecords.filter((ir) => {
      if (excludeIntern && ir.id === excludeIntern.id) return false;
      return (
        ir.mentorId === mentor.id ||
        (ir.mentorName && mName && ir.mentorName.trim().toLowerCase() === mName)
      );
    }).length;
  };

  const activeMentors = useMemo(() => {
    const base = data?.mentors || [];
    return base.map((m) => {
      const assigned = internshipRecords.filter(
        (ir) => ir.mentorId === m.id || ir.mentorName?.trim().toLowerCase() === m.name?.trim().toLowerCase()
      );
      return {
        ...m,
        assignedCount: assigned.length,
        assignedInterns: assigned,
      };
    });
  }, [data?.mentors, internshipRecords]);

  const handleConfirmAssignMentor = () => {
    if (!assignMentorModalIntern || !selectedMentorIdToAssign) {
      showToast("Please select a faculty mentor.", "error");
      return;
    }
    const selectedMentor = (data?.mentors || []).find((m) => m.id === selectedMentorIdToAssign);
    if (!selectedMentor) return;

    if (getMentorInternCount(selectedMentor, assignMentorModalIntern) >= MAX_MENTOR_TEAMS) {
      showToast(`Capacity limit reached: ${selectedMentor.name} already guides ${MAX_MENTOR_TEAMS} interns.`, "error");
      return;
    }

    setInternOverrides((prev) => ({
      ...prev,
      [assignMentorModalIntern.id]: {
        ...(prev[assignMentorModalIntern.id] || {}),
        mentorId: selectedMentor.id,
        mentorName: selectedMentor.name,
        mentorEmail: selectedMentor.email,
      },
    }));
    showToast(`Assigned ${selectedMentor.name} as Faculty Mentor for ${assignMentorModalIntern.studentName}!`, "success");
    setAssignMentorModalIntern(null);
    setSelectedMentorIdToAssign("");
  };

  // Section 4: Internship Announcements
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annRecipients, setAnnRecipients] = useState("ALL");
  const [annSendEmail, setAnnSendEmail] = useState(true);
  const [annSendInApp, setAnnSendInApp] = useState(true);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSendingAnn, setIsSendingAnn] = useState(false);
  const [annFiles, setAnnFiles] = useState([]);
  const [selectedAnnouncementModal, setSelectedAnnouncementModal] = useState(null);
  const [annHistorySearch, setAnnHistorySearch] = useState("");
  const [annFilterAudience, setAnnFilterAudience] = useState("ALL");
  const [showComposeModal, setShowComposeModal] = useState(false);

  const [announcementHistory, setAnnouncementHistory] = useState([
    {
      id: "INT-ANN-101",
      title: "📢 7th & 8th Semester Internship Offer Letter & NOC Submission Deadline",
      message:
        "All students undertaking 7th or 8th semester industry internships must upload their official company offer letter, joining date, and industry mentor contact in the Student Internship Portal by September 20th.",
      recipients: "All Internship Students (7th & 8th Sem)",
      sentAt: "Sep 08, 2026 • 10:30 AM",
      emailCount: 64,
      inAppCount: 64,
      status: "Delivered",
      files: [{ name: "Internship_Offer_Letter_NOC_Format.pdf", sizeFormatted: "410 KB" }],
    },
    {
      id: "INT-ANN-102",
      title: "📅 Internship Review 1 (CIA - 50 Marks) Evaluation Schedule",
      message:
        "Review 1 evaluations covering Offer Scope (15M), Company Onboarding (15M), and Weekly Log & Presentation (20M) will take place on October 12th. Ensure your weekly logbooks are signed by your industry mentor.",
      recipients: "7th Semester Internship Cohort",
      sentAt: "Sep 05, 2026 • 02:15 PM",
      emailCount: 38,
      inAppCount: 38,
      status: "Delivered",
      files: [{ name: "Internship_Review1_Rubric_50M.pdf", sizeFormatted: "320 KB" }],
    },
    {
      id: "INT-ANN-103",
      title: "📋 Final Internship Project Report & Industry Appraisal Guidelines",
      message:
        "Faculty mentors are requested to verify industry mentor appraisal forms before signing off on Review 2 (ESE) marks and Final Internship Project Reports.",
      recipients: "Faculty Mentors",
      sentAt: "Aug 29, 2026 • 11:00 AM",
      emailCount: 16,
      inAppCount: 16,
      status: "Delivered",
      files: [{ name: "Final_Internship_Report_Template.docx", sizeFormatted: "950 KB" }],
    },
  ]);

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const handleAnnFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (!selectedFiles.length) return;
    selectedFiles.forEach((file) => {
      if (file.size > 25 * 1024 * 1024) {
        showToast(`"${file.name}" exceeds 25MB limit.`, "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAnnFiles((prev) => [
          ...prev,
          {
            id: `FILE-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            name: file.name,
            size: file.size,
            sizeFormatted: formatFileSize(file.size),
            type: file.type || "application/octet-stream",
            dataUrl: reader.result,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const downloadFile = (file) => {
    if (file.dataUrl) {
      const a = document.createElement("a");
      a.href = file.dataUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      showToast(`Downloading internship circular: ${file.name}`, "info");
    }
  };

  const handleSendAnnouncement = async () => {
    if (!annTitle || !annMessage) {
      showToast("Please fill out the title and message.", "error");
      return;
    }
    setIsSendingAnn(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          message: annMessage,
          recipients: annRecipients,
          sendEmail: annSendEmail,
          sendInApp: annSendInApp,
          files: annFiles.map((f) => ({
            id: f.id,
            name: f.name,
            size: f.size,
            sizeFormatted: f.sizeFormatted,
            type: f.type,
            dataUrl: f.dataUrl,
          })),
        }),
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to broadcast internship announcement");

      showToast(resData.message || "Internship announcement broadcast successfully!", "success");
      if (publishNotice) {
        publishNotice({
          title: annTitle,
          content: annMessage,
          priority: "high",
          files: [...annFiles],
        });
      }

      const recipientLabels = {
        ALL: "All Internship Students & Faculty",
        STUDENTS: "All Internship Students (7th & 8th Sem)",
        MENTORS: "Faculty Internship Mentors",
        SEM_7: "7th Semester Internship Cohort",
        SEM_8: "8th Semester Internship Cohort",
      };
      const now = new Date();
      const formattedDate =
        now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) +
        " • " +
        now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

      setAnnouncementHistory((prev) => [
        {
          id: `INT-ANN-${Date.now()}`,
          title: annTitle,
          message: annMessage,
          recipients: recipientLabels[annRecipients] || annRecipients,
          sentAt: formattedDate,
          emailCount: resData.stats?.emailCount || (annSendEmail ? resData.stats?.targetUsersCount || 40 : 0),
          inAppCount: resData.stats?.notificationCount || (annSendInApp ? resData.stats?.targetUsersCount || 40 : 0),
          status: "Delivered",
          files: [...annFiles],
        },
        ...prev,
      ]);

      setAnnTitle("");
      setAnnMessage("");
      setAnnFiles([]);
      setShowPreviewModal(false);
      setShowComposeModal(false);
    } catch (err) {
      showToast(err.message || "Network error sending announcement", "error");
    } finally {
      setIsSendingAnn(false);
    }
  };

  const filteredAnnouncements = announcementHistory.filter((item) => {
    const query = (annHistorySearch || "").toLowerCase().trim();
    const matchesSearch =
      !query ||
      (item.title && item.title.toLowerCase().includes(query)) ||
      (item.message && item.message.toLowerCase().includes(query)) ||
      (item.recipients && item.recipients.toLowerCase().includes(query));

    const matchesAudience =
      annFilterAudience === "ALL" ||
      (annFilterAudience === "SEM_7" && item.recipients.includes("7th")) ||
      (annFilterAudience === "SEM_8" && item.recipients.includes("8th")) ||
      (annFilterAudience === "MENTORS" && (item.recipients.includes("Mentor") || item.recipients.includes("Faculty")));

    return matchesSearch && matchesAudience;
  });

  // Section 5: Internship Student Doubts
  const [internshipDoubts, setInternshipDoubts] = useState(INITIAL_INTERNSHIP_DOUBTS);
  const [queryReplyTexts, setQueryReplyTexts] = useState({});
  const [queryStatusFilter, setQueryStatusFilter] = useState("ALL");
  const [querySearchTerm, setQuerySearchTerm] = useState("");
  const [selectedDoubtModal, setSelectedDoubtModal] = useState(null);

  const handleSendDoubtReply = (queryId) => {
    const text = queryReplyTexts[queryId];
    if (!text || !text.trim()) {
      showToast("Please type a reply message first.", "warning");
      return;
    }
    const newReply = {
      id: `INT-REP-${Date.now()}`,
      responderName: profileForm.fullName || "Dr. Ananya Sharma",
      responderRole: "Internship Coordinator",
      message: text.trim(),
      createdAt: new Date().toISOString(),
    };
    setInternshipDoubts((prev) =>
      prev.map((q) => (q.id === queryId ? { ...q, status: "RESOLVED", replies: [...(q.replies || []), newReply] } : q))
    );
    showToast("Official internship guidance reply sent.", "success");
    setQueryReplyTexts((prev) => ({ ...prev, [queryId]: "" }));
  };

  const handleResolveDoubt = (queryId) => {
    setInternshipDoubts((prev) => prev.map((q) => (q.id === queryId ? { ...q, status: "RESOLVED" } : q)));
    showToast("Internship doubt marked as resolved.", "success");
  };

  // Section 6: Internship Marks Drill-Down (Semester -> Faculty Mentor -> Review 1 / Review 2 -> Official Sheet)
  const [selectedMarksSem, setSelectedMarksSem] = useState(null);
  const [selectedMarksMentor, setSelectedMarksMentor] = useState(null);
  const [selectedMarksReviewPhase, setSelectedMarksReviewPhase] = useState(null);
  const [marksMentorSearch, setMarksMentorSearch] = useState("");

  useEffect(() => {
    if (activeTab === "marks") {
      if (semParam) {
        const decoded = decodeURIComponent(semParam);
        if (decoded.includes("7")) setSelectedMarksSem("7th Semester");
        else if (decoded.includes("8")) setSelectedMarksSem("8th Semester");
      } else {
        setSelectedMarksSem(null);
        setSelectedMarksMentor(null);
        setSelectedMarksReviewPhase(null);
      }
    }
  }, [semParam, activeTab]);

  const handleOpenMarksSem = (semName) => {
    setSelectedMarksSem(semName);
    setSelectedMarksMentor(null);
    setSelectedMarksReviewPhase(null);
    setMarksMentorSearch("");
    router.push(`/internship-coordinator?tab=marks&sem=${encodeURIComponent(semName)}`);
  };

  const handleBackToAllMarksSem = () => {
    setSelectedMarksSem(null);
    setSelectedMarksMentor(null);
    setSelectedMarksReviewPhase(null);
    setMarksMentorSearch("");
    router.push("/internship-coordinator?tab=marks");
  };

  const INTERNSHIP_MARKS_SEMESTERS = [
    {
      id: "7th Semester",
      semKey: "7th",
      name: "7th Semester Internships",
      shortName: "7th Sem",
      badge: "Pre-Final Industry Track",
      subtitle: "Offer Verification, Onboarding & 2 Reviews",
      focus: "Review 1 (CIA - 50M) & Review 2 (ESE - 50M) Internship Rubrics",
      icon: "💼",
      badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    },
    {
      id: "8th Semester",
      semKey: "8th",
      name: "8th Semester Internships",
      shortName: "8th Sem",
      badge: "Final Semester Placement",
      subtitle: "Full-Time Corporate Internship & Report Defense",
      focus: "Industry Deliverables, Appraisal Feedback & Final Internship Report Viva",
      icon: "🏢",
      badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
  ];

  const getMentorsForMarksSem = (semName) => {
    const semKey = semName.includes("7") ? "7th" : "8th";
    const semList = internshipRecords.filter((r) => r.semester === semKey);
    return activeMentors.map((mentor) => {
      const matched = semList.filter(
        (ir) => ir.mentorId === mentor.id || ir.mentorName?.trim().toLowerCase() === mentor.name?.trim().toLowerCase()
      );
      const count = matched.length > 0 ? matched.length : semList.length;
      const targetList = matched.length > 0 ? matched : semList;
      return {
        ...mentor,
        semester: semName,
        assignedInternsCount: count,
        review1Status: targetList.some((m) => !m.review1Completed) ? "In Progress" : "Submitted",
        review2Status: targetList.some((m) => !m.review2Completed) ? "Pending" : "Submitted",
      };
    });
  };

  const getInternshipSheetData = (semName, mentor, phaseName) => {
    const semKey = semName.includes("7") ? "7th" : "8th";
    const semList = internshipRecords.filter((r) => r.semester === semKey);
    const assignedToMentor = mentor
      ? semList.filter(
          (ir) => ir.mentorId === mentor.id || ir.mentorName?.trim().toLowerCase() === mentor.name?.trim().toLowerCase()
        )
      : [];
    const rows = assignedToMentor.length > 0 ? assignedToMentor : semList;
    const isPhase1 = phaseName === "Review 1";

    return rows.map((ir, idx) => {
      if (isPhase1) {
        const s = ir.review1Scores || { scope: 0, onboarding: 0, presentation: 0 };
        const total = (Number(s.scope) || 0) + (Number(s.onboarding) || 0) + (Number(s.presentation) || 0);
        return {
          ...ir,
          slNo: idx + 1,
          c1: Number(s.scope) || 0,
          c2: Number(s.onboarding) || 0,
          c3: Number(s.presentation) || 0,
          totalMarks: total,
          maxMarks: 50,
          percentage: `${((total / 50) * 100).toFixed(1)}%`,
          status: ir.review1Completed ? "Submitted" : "Pending",
          remarks: ir.review1MentorRemarks || "Awaiting Review 1 evaluation remarks.",
        };
      } else {
        const s = ir.review2Scores || { implementation: 0, industryFeedback: 0, viva: 0 };
        const total = (Number(s.implementation) || 0) + (Number(s.industryFeedback) || 0) + (Number(s.viva) || 0);
        return {
          ...ir,
          slNo: idx + 1,
          c1: Number(s.implementation) || 0,
          c2: Number(s.industryFeedback) || 0,
          c3: Number(s.viva) || 0,
          totalMarks: total,
          maxMarks: 50,
          percentage: `${((total / 50) * 100).toFixed(1)}%`,
          status: ir.review2Completed ? "Submitted" : "Pending",
          remarks: ir.review2MentorRemarks || "Awaiting Review 2 evaluation remarks.",
        };
      }
    });
  };

  const handleDownloadInternshipSheet = (semName, mentor, phaseName) => {
    const sheetRows = getInternshipSheetData(semName, mentor, phaseName);
    const isPhase1 = phaseName === "Review 1";
    const cHeaders = isPhase1
      ? ["Offer Scope (15)", "Onboarding & Study (15)", "Weekly Log & Pres (20)"]
      : ["Implementation (20)", "Industry Feedback (15)", "Final Viva (15)"];

    let csv = "\uFEFF";
    csv += `INTERNSHIP EVALUATION MARKS SHEET (${semName.toUpperCase()} — ${phaseName.toUpperCase()})\r\n`;
    csv += `Faculty Mentor:,"${mentor?.name || "Faculty Mentor"}"\r\n`;
    csv += `Generated Date:,"${new Date().toLocaleDateString("en-IN")}"\r\n\r\n`;
    csv += [
      "Sl No",
      "Intern ID",
      "Student Name",
      "Register No",
      "Company",
      "Role",
      "Work Mode",
      "Faculty Mentor",
      ...cHeaders,
      "Total (50)",
      "Percentage",
      "Status",
      "Remarks",
    ]
      .map((h) => `"${h}"`)
      .join(",") + "\r\n";

    sheetRows.forEach((r) => {
      csv +=
        [
          r.slNo,
          r.internCode,
          r.studentName,
          r.registerNo,
          r.companyName,
          r.roleTitle,
          r.workMode,
          r.mentorName,
          r.c1,
          r.c2,
          r.c3,
          r.totalMarks,
          r.percentage,
          r.status,
          r.remarks,
        ]
          .map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`)
          .join(",") + "\r\n";
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Internship_Marks_${semName.replace(/\s+/g, "_")}_${phaseName.replace(/\s+/g, "_")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Internship Evaluation Sheet (${phaseName}) downloaded!`, "success");
  };

  // Coordinator Profile Form
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.name || "Dr. Ananya Sharma",
    employeeId: "EMP-2045",
    email: user?.email || "internship.coordinator@college.edu",
    phone: "+91 98450 33445",
    department: "Computer Science & Engineering",
    designation: "Internship Coordinator & Industry Relations Lead",
    officeLocation: "Placement & Industry Relations Wing, Block B Room 204",
    academicDuties:
      "7th & 8th Semester Internship onboarding, NOC & Offer Letter verification, Review 1 (CIA) & Review 2 (ESE) panel coordination, and Final Internship Report certification.",
    bio: "Faculty Internship Coordinator bridging academic engineering cohorts with industry partners, ensuring structured mentorship, verified corporate placements, and rubric-driven internship assessments.",
  });

  useEffect(() => {
    if (user?.name || user?.email) {
      setProfileForm((prev) => ({
        ...prev,
        fullName: user.name || prev.fullName,
        email: user.email || prev.email,
      }));
    }
  }, [user?.name, user?.email]);

  const handleProfileSave = (e) => {
    if (e) e.preventDefault();
    showToast("Internship Coordinator profile updated successfully!", "success");
    setIsEditingProfile(false);
  };

  const firstNameDisplay = user?.name
    ? user.name.startsWith("Dr.") || user.name.startsWith("Prof.")
      ? user.name.split(" ").slice(0, 2).join(" ")
      : user.name.split(" ")[0]
    : "Coordinator";

  return (
    <div className="space-y-6 w-full max-w-[1680px] mx-auto">
      {/* ===================================================================== */}
      {/* TOP BANNER GREETING (ONLY ON MASTER DASHBOARD)                        */}
      {/* ===================================================================== */}
      {activeTab === "dashboard" && (
        <div className="relative overflow-hidden bg-gradient-to-br from-[#FFDAC5] to-[#FFECD9] border border-[#FF5F38]/40 rounded-3xl p-8 sm:p-10 lg:p-12 shadow-md mb-8">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]" />
                <span className="text-[#FF5F38] text-xs sm:text-sm font-black uppercase tracking-wider">
                  Internship Coordinator Portal
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111827] tracking-tight leading-[1.12]">
                Welcome back,
                <br />
                <span className="text-[#FF5F38]">{firstNameDisplay}!</span>
              </h1>
              <p className="text-slate-600 font-medium text-base sm:text-lg leading-relaxed max-w-xl">
                &ldquo;Guiding industry readiness, verified placements, and structured 2-phase internship reviews across 7th &amp; 8th semesters.&rdquo;
              </p>
            </div>

            <div className="hidden md:flex flex-shrink-0 relative">
              <div className="absolute inset-0 bg-[#FF5F38]/10 blur-3xl rounded-full" />
              <span className="text-[128px] lg:text-[148px] filter drop-shadow-xl relative z-10 animate-[bounce_3s_infinite]">
                💼
              </span>
            </div>
          </div>
          <div className="absolute top-0 right-0 -mt-10 -mr-10 text-[180px] text-[#FF5F38]/5 transform rotate-12 blur-sm pointer-events-none">
            💼
          </div>
          <div className="absolute bottom-10 left-1/2 w-4 h-4 rounded-full bg-[#FF5F38]/40" />
          <div className="absolute top-10 right-1/4 w-3 h-3 rounded-full bg-[#FF5F38]/60" />
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 1: MASTER DASHBOARD                                           */}
      {/* ===================================================================== */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          {/* Interactive Faculty Mentors Allocation Card */}
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm hover:shadow-md transition">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center shrink-0 border border-[#FF5F38]/20">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      🛡️ Workload Capped ({MAX_MENTOR_TEAMS} Max)
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Internship Supervision
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#111827] mt-1">
                    Faculty Mentors &amp; Intern Allocation
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                    Assign and balance faculty mentors across 7th &amp; 8th semester student internships to oversee offer letters, weekly logs, and Review 1 &amp; 2 evaluations.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleTabChange("mentors")}
                  className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-extrabold text-xs rounded-2xl shadow-md shadow-[#FF5F38]/20 transition flex items-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Manage Mentors</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 2 Internship Management Cards (7th Sem & 8th Sem) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {/* Card 01: 7th Semester Internships */}
            <div className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-lg rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 group">
              <div className="absolute top-6 left-6 px-3 py-1 bg-[#FF5F38]/10 text-[#FF5F38] font-black text-sm rounded-lg">
                01
              </div>
              <div className="absolute top-6 right-6">
                <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[11px] font-extrabold font-mono">
                  Phase 1 Track
                </span>
              </div>

              <div>
                <div className="flex justify-center mt-8 mb-6 relative">
                  <div className="absolute inset-0 bg-yellow-400/20 blur-xl rounded-full" />
                  <span className="text-[80px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110">
                    💼
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                    7th Semester Internships
                  </h3>
                  <p className="text-sm font-bold text-slate-500">
                    Industry Onboarding &amp; Offer Verification
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed min-h-[40px]">
                    Company details, offer letter verification, Review 1 (CIA - 50M) and Review 2 (ESE - 50M) tracking.
                  </p>
                </div>

                <div className="p-3.5 bg-[#FAF2EC] border border-[#EADBD0]/60 rounded-2xl space-y-2 text-xs my-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Interns Enrolled:</span>
                    <span className="font-extrabold text-[#111827] font-mono">{sem7Interns.length} Students</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Offer Letters Uploaded:</span>
                    <span className="font-extrabold text-emerald-600">
                      {sem7Interns.filter((s) => s.offerLetter).length} / {sem7Interns.length} Uploaded
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Review 1 Completed:</span>
                    <span className="font-extrabold text-indigo-600">
                      {sem7Interns.filter((s) => s.review1Completed).length} / {sem7Interns.length} Evaluated
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-600">Cohort Progress</span>
                    <span className="text-emerald-600 font-mono">
                      {Math.round(
                        (sem7Interns.filter((s) => s.review1Completed).length / Math.max(1, sem7Interns.length)) * 100
                      )}
                      % Completed
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#0D7A5F] h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round(
                          (sem7Interns.filter((s) => s.review1Completed).length / Math.max(1, sem7Interns.length)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedSemFilter("7th");
                  handleTabChange("students");
                }}
                className="mt-6 flex items-center justify-between text-[#FF5F38] font-bold text-sm hover:text-[#E54D26] group/btn cursor-pointer"
              >
                <span>View 7th Sem Interns</span>
                <div className="w-8 h-8 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover/btn:bg-[#FF5F38] group-hover/btn:text-white transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            </div>

            {/* Card 02: 8th Semester Internships */}
            <div className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-lg rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 group">
              <div className="absolute top-6 left-6 px-3 py-1 bg-slate-100 text-slate-600 font-black text-sm rounded-lg">
                02
              </div>
              <div className="absolute top-6 right-6">
                <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-extrabold font-mono">
                  Final Phase
                </span>
              </div>

              <div>
                <div className="flex justify-center mt-8 mb-6 relative">
                  <div className="absolute inset-0 bg-slate-400/10 blur-xl rounded-full" />
                  <span className="text-[80px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110">
                    🏢
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                    8th Semester Internships
                  </h3>
                  <p className="text-sm font-bold text-slate-500">
                    Full-Time Corporate Track &amp; Final Viva
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed min-h-[40px]">
                    Final semester industry placements, 2-phase viva evaluation, industry mentor appraisal &amp; final report.
                  </p>
                </div>

                <div className="p-3.5 bg-[#FAF2EC] border border-[#EADBD0]/60 rounded-2xl space-y-2 text-xs my-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Interns Enrolled:</span>
                    <span className="font-extrabold text-[#111827] font-mono">{sem8Interns.length} Students</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">2 Reviews Completed:</span>
                    <span className="font-extrabold text-emerald-600">
                      {sem8Interns.filter((s) => s.review1Completed && s.review2Completed).length} / {sem8Interns.length} Done
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 font-medium">Final Reports Submitted:</span>
                    <span className="font-extrabold text-indigo-600">
                      {sem8Interns.filter((s) => s.finalReportSubmitted).length} / {sem8Interns.length} Submitted
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-600">Cohort Progress</span>
                    <span className="text-blue-600 font-mono">
                      {Math.round(
                        (sem8Interns.filter((s) => s.review2Completed).length / Math.max(1, sem8Interns.length)) * 100
                      )}
                      % Completed
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round(
                          (sem8Interns.filter((s) => s.review2Completed).length / Math.max(1, sem8Interns.length)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedSemFilter("8th");
                  handleTabChange("students");
                }}
                className="mt-6 flex items-center justify-between text-[#FF5F38] font-bold text-sm hover:text-[#E54D26] group/btn cursor-pointer opacity-85 hover:opacity-100"
              >
                <span>View 8th Sem Interns</span>
                <div className="w-8 h-8 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover/btn:bg-[#FF5F38] group-hover/btn:text-white transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 2: INTERNSHIP STUDENT & PLACEMENT DIRECTORY                   */}
      {/* ===================================================================== */}
      {(activeTab === "students" || activeTab === "sem7" || activeTab === "sem8") && (
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EADBD0] pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                  {selectedSemFilter === "7th" || activeTab === "sem7"
                    ? "7TH SEMESTER"
                    : selectedSemFilter === "8th" || activeTab === "sem8"
                    ? "8TH SEMESTER"
                    : "7TH & 8TH SEMESTERS"}
                </span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Internship Placement Directory
                </span>
              </div>
              <h2 className="text-xl font-black text-[#111827] flex items-center gap-2 mt-1">
                <Users className="w-6 h-6 text-[#FF5F38]" /> Student Internships &amp; Company Placements
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Inspect student company placements, offer letters, industry mentors, Review 1 &amp; Review 2 marks, and final internship project reports.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-center min-w-[85px]">
                <div className="text-base font-black font-mono text-[#111827]">{filteredInterns.length}</div>
                <div className="text-[10px] font-bold text-slate-500">Interns</div>
              </div>
              <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-center min-w-[85px]">
                <div className="text-base font-black font-mono text-emerald-700">
                  {filteredInterns.filter((s) => s.offerVerified).length}
                </div>
                <div className="text-[10px] font-bold text-emerald-600">Offers Verified</div>
              </div>
              <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-2xl text-center min-w-[85px]">
                <div className="text-base font-black font-mono text-amber-700">
                  {filteredInterns.filter((s) => s.finalReportSubmitted).length}
                </div>
                <div className="text-[10px] font-bold text-amber-600">Reports In</div>
              </div>
            </div>
          </div>

          {/* Sub-bar: Layout switcher & semester filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center bg-[#FAF2EC] p-1 rounded-2xl border border-[#EADBD0]">
                <button
                  type="button"
                  onClick={() => setTeamViewMode("table")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                    teamViewMode === "table" ? "bg-[#FF5F38] text-white shadow-xs" : "text-slate-600 hover:text-[#111827]"
                  }`}
                >
                  <Table className="w-3.5 h-3.5" /> Table View
                </button>
                <button
                  type="button"
                  onClick={() => setTeamViewMode("cards")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                    teamViewMode === "cards" ? "bg-[#FF5F38] text-white shadow-xs" : "text-slate-600 hover:text-[#111827]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards View
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-[#FAF2EC] p-1 rounded-2xl border border-[#EADBD0]">
                {[
                  { key: "ALL", label: "All Interns" },
                  { key: "7th", label: "7th Sem" },
                  { key: "8th", label: "8th Sem" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedSemFilter(opt.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedSemFilter === opt.key
                        ? "bg-white text-[#111827] shadow-2xs border border-[#EADBD0]"
                        : "text-slate-500 hover:text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleTabChange("dashboard")}
              className="px-3.5 py-2 bg-[#FAF2EC] hover:bg-[#EADBD0] text-xs font-bold text-[#111827] rounded-xl border border-[#EADBD0] transition inline-flex items-center gap-1.5 cursor-pointer self-start"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FF5F38]" /> Back to Dashboard
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, USN/Register No, company, role, work mode, or faculty mentor..."
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              className="w-full bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#FF5F38]"
            />
          </div>

          {teamViewMode === "table" ? (
            <div className="overflow-hidden rounded-2xl border border-[#EADBD0] bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#111827] border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-bold uppercase tracking-wider text-[#334E68] select-none">
                      <th className="py-4 px-4 whitespace-nowrap">INTERN ID</th>
                      <th className="py-4 px-4 whitespace-nowrap">STUDENT &amp; USN</th>
                      <th className="py-4 px-4 whitespace-nowrap">COMPANY &amp; ROLE</th>
                      <th className="py-4 px-4 whitespace-nowrap">OFFER LETTER</th>
                      <th className="py-4 px-4 whitespace-nowrap">MENTOR</th>
                      <th className="py-4 px-4 whitespace-nowrap">REVIEWS (100M)</th>
                      <th className="py-4 px-4 whitespace-nowrap">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E6DE]">
                    {filteredInterns.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                          No matching internship records found.
                        </td>
                      </tr>
                    ) : (
                      filteredInterns.map((intern) => {
                        const totalComposite =
                          (intern.review1Total ?? 0) + (intern.review2Total ?? 0);
                        return (
                          <tr
                            key={intern.id}
                            onClick={() => setSelectedInternModal(intern)}
                            className="hover:bg-[#FAF2EC]/40 transition-colors group cursor-pointer"
                            title="Click to inspect offer letter, reviews & report"
                          >
                            <td className="py-4 px-4 align-top whitespace-nowrap">
                              <span className="px-3 py-1.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-lg text-xs font-bold font-mono text-[#111827] inline-block">
                                {intern.internCode}
                              </span>
                              <div className="text-[10px] font-bold text-[#FF5F38] mt-1">{intern.semesterLabel}</div>
                            </td>

                            <td className="py-4 px-4 align-top whitespace-nowrap">
                              <div className="font-extrabold text-[#111827] text-xs">{intern.studentName}</div>
                              <div className="mt-1">
                                <span className="px-2 py-0.5 bg-[#F0F4F8] border border-[#D9E2EC] text-[#334E68] font-mono font-semibold text-[11px] rounded-md">
                                  {intern.registerNo}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono mt-1 flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" /> {intern.phone}
                              </div>
                            </td>

                            <td className="py-4 px-4 align-top min-w-[210px]">
                              <div className="font-bold text-[#111827] text-xs">{intern.companyName}</div>
                              <div className="text-[11px] text-slate-600 mt-0.5">{intern.roleTitle}</div>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF2EC] border border-[#EADBD0] text-[#111827]">
                                  {intern.workMode}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">
                                  {intern.startDate} → {intern.endDate}
                                </span>
                              </div>
                            </td>

                            <td className="py-4 px-4 align-top">
                              {intern.offerLetter ? (
                                <div className="space-y-1">
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold max-w-[170px] truncate">
                                    <FileCheck2 className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{intern.offerLetter.name}</span>
                                  </div>
                                  <div className="text-[10px] font-bold">
                                    {intern.offerVerified ? (
                                      <span className="text-emerald-700">✓ Coordinator Verified</span>
                                    ) : (
                                      <span className="text-amber-700">⏳ Pending Verification</span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11px] text-amber-700 font-semibold">Not Uploaded</span>
                              )}
                            </td>

                            <td className="py-4 px-4 align-top">
                              <div className="font-bold text-[#111827] text-xs">{intern.mentorName || "Unassigned"}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                Industry: {intern.industryMentor || "N/A"}
                              </div>
                            </td>

                            <td className="py-4 px-4 align-top whitespace-nowrap font-mono">
                              <div className="text-xs font-black text-[#111827]">{totalComposite} / 100</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                R1: {intern.review1Total ?? "—"}/50 • R2: {intern.review2Total ?? "—"}/50
                              </div>
                            </td>

                            <td className="py-4 px-4 align-top whitespace-nowrap">
                              {intern.finalReportVerified ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-emerald-800 bg-[#E6F8F0] border border-emerald-300">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Report Verified
                                </span>
                              ) : intern.finalReportSubmitted ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200">
                                  <FileText className="w-3.5 h-3.5 text-indigo-600" /> Report Submitted
                                </span>
                              ) : intern.review1Completed ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-amber-800 bg-[#FEF8EC] border border-amber-300">
                                  <Clock className="w-3.5 h-3.5 text-amber-600" /> In Progress
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200">
                                  <Clock className="w-3.5 h-3.5 text-slate-500" /> Onboarding
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInterns.map((intern) => {
                const totalComposite = (intern.review1Total ?? 0) + (intern.review2Total ?? 0);
                return (
                  <div
                    key={intern.id}
                    className="p-5 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] hover:bg-[#FAF2EC] transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 bg-[#FF5F38]/15 text-[#FF5F38] rounded-full text-xs font-extrabold font-mono">
                          {intern.internCode}
                        </span>
                        <h3 className="text-sm font-extrabold text-[#111827]">{intern.studentName}</h3>
                        <span className="px-2 py-0.5 bg-white border border-[#EADBD0] rounded-md text-[11px] font-mono text-slate-600">
                          {intern.registerNo}
                        </span>
                        <span className="px-2.5 py-0.5 bg-slate-200 text-slate-700 rounded-full text-[11px] font-semibold">
                          {intern.semesterLabel}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#111827]">
                        {intern.companyName} — {intern.roleTitle} ({intern.workMode})
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                        <span>
                          <strong className="text-slate-400">Faculty Mentor:</strong>{" "}
                          <span className="text-emerald-700 font-bold">{intern.mentorName || "Unassigned"}</span>
                        </span>
                        <span>
                          <strong className="text-slate-400">Industry Mentor:</strong> {intern.industryMentor}
                        </span>
                        <span className="font-mono font-bold text-indigo-700">Score: {totalComposite}/100</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedInternModal(intern)}
                      className="px-4 py-2 bg-white hover:bg-slate-100 text-[#111827] font-bold text-xs rounded-xl border border-[#EADBD0] shadow-xs transition flex items-center gap-1.5 cursor-pointer self-start lg:self-center"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#FF5F38]" /> Inspect Internship
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 3: FACULTY MENTORS & INTERN ALLOCATION PANEL                  */}
      {/* ===================================================================== */}
      {(activeTab === "mentors" || activeTab === "reviewers") && (() => {
        const filteredAllocations = internshipRecords.filter((ir) => {
          const matchesSem = mentorSemFilter === "ALL" || ir.semester === mentorSemFilter;
          const hasMentor = !!ir.mentorName;
          const matchesStatus =
            mentorStatusFilter === "ALL"
              ? true
              : mentorStatusFilter === "ASSIGNED"
              ? hasMentor
              : !hasMentor;
          const q = mentorSearch.toLowerCase();
          const matchesSearch =
            !q ||
            ir.studentName.toLowerCase().includes(q) ||
            ir.internCode.toLowerCase().includes(q) ||
            ir.companyName.toLowerCase().includes(q) ||
            (ir.industryMentor && ir.industryMentor.toLowerCase().includes(q)) ||
            (ir.mentorName && ir.mentorName.toLowerCase().includes(q));
          return matchesSem && matchesStatus && matchesSearch;
        });

        const mentoredCount = internshipRecords.filter((r) => !!r.mentorName).length;

        return (
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EADBD0] pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Faculty Supervision
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Internship Mentorship Panel
                  </span>
                </div>
                <h2 className="text-xl font-black text-[#111827] flex items-center gap-2 mt-1">
                  <UserCheck className="w-6 h-6 text-[#FF5F38]" /> Faculty Mentors &amp; Intern Allocation
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  Assign faculty mentors to guide 7th &amp; 8th semester interns, review offer letters, and grade Review 1 (CIA) &amp; Review 2 (ESE) internship evaluations.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-center min-w-[85px]">
                  <div className="text-base font-black font-mono text-[#111827]">{internshipRecords.length}</div>
                  <div className="text-[10px] font-bold text-slate-500">Interns</div>
                </div>
                <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-center min-w-[85px]">
                  <div className="text-base font-black font-mono text-emerald-700">{activeMentors.length}</div>
                  <div className="text-[10px] font-bold text-emerald-600">Mentors</div>
                </div>
                <div className="px-3 py-2 bg-sky-50 border border-sky-200 rounded-2xl text-center min-w-[85px]">
                  <div className="text-base font-black font-mono text-sky-700">{mentoredCount}</div>
                  <div className="text-[10px] font-bold text-sky-600">Mentored</div>
                </div>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 bg-[#FAF2EC] p-1.5 rounded-2xl border border-[#EADBD0]">
                <button
                  type="button"
                  onClick={() => setMentorSubTab("interns")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    mentorSubTab === "interns" ? "bg-[#FF5F38] text-white shadow-xs" : "text-slate-600 hover:text-[#111827]"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Assign Interns ({filteredAllocations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMentorSubTab("mentors")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    mentorSubTab === "mentors" ? "bg-[#FF5F38] text-white shadow-xs" : "text-slate-600 hover:text-[#111827]"
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" /> Mentors Directory ({activeMentors.length})
                </button>
              </div>

              {mentorSubTab === "interns" && (
                <div className="flex items-center gap-2">
                  <select
                    value={mentorSemFilter}
                    onChange={(e) => setMentorSemFilter(e.target.value)}
                    className="bg-[#FAF2EC] border border-[#EADBD0] rounded-xl px-3 py-2 text-xs font-bold text-[#111827] focus:outline-none"
                  >
                    <option value="ALL">All Internship Semesters</option>
                    <option value="7th">7th Semester</option>
                    <option value="8th">8th Semester</option>
                  </select>
                  <select
                    value={mentorStatusFilter}
                    onChange={(e) => setMentorStatusFilter(e.target.value)}
                    className="bg-[#FAF2EC] border border-[#EADBD0] rounded-xl px-3 py-2 text-xs font-bold text-[#111827] focus:outline-none"
                  >
                    <option value="ALL">All Status</option>
                    <option value="UNASSIGNED">Unassigned Only</option>
                    <option value="ASSIGNED">Assigned Only</option>
                  </select>
                </div>
              )}
            </div>

            {/* Sub-tab 1: Assign Interns */}
            {mentorSubTab === "interns" && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by intern name, company, industry mentor, or faculty mentor..."
                    value={mentorSearch}
                    onChange={(e) => setMentorSearch(e.target.value)}
                    className="w-full bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-[#111827] focus:outline-none focus:border-[#FF5F38]"
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#EADBD0] bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full table-fixed text-left text-xs text-[#111827] border-collapse min-w-[780px]">
                      <thead>
                        <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68] select-none">
                          <th className="py-3 px-3 w-[18%]">Intern &amp; Sem</th>
                          <th className="py-3 px-3 w-[25%]">Company &amp; Role</th>
                          <th className="py-3 px-3 w-[22%]">Industry Mentor</th>
                          <th className="py-3 px-3 w-[21%]">Faculty Mentor</th>
                          <th className="py-3 px-3 w-[14%] text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADBD0]/60">
                        {filteredAllocations.map((intern) => (
                          <tr key={intern.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3.5 px-3 align-top">
                              <div className="font-extrabold text-[#111827] text-xs">{intern.studentName}</div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#FAF2EC] text-[#FF5F38] border border-[#EADBD0]">
                                  {intern.semester} Sem
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">{intern.registerNo}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top">
                              <div className="font-bold text-slate-900 text-xs line-clamp-1">{intern.companyName}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {intern.roleTitle} • {intern.workMode}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top">
                              <div className="font-semibold text-slate-800 text-xs truncate">
                                {intern.industryMentor || "Not specified"}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                {intern.startDate} → {intern.endDate}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top">
                              {intern.mentorName ? (
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 rounded-md bg-[#0A1628] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                                    {intern.mentorName.charAt(0)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-extrabold text-[#111827] text-xs truncate">{intern.mentorName}</div>
                                    <div className="text-[9px] text-[#FF5F38] font-bold">Faculty Mentor</div>
                                  </div>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                                  <AlertCircle className="w-2.5 h-2.5 text-amber-600" /> Needs Mentor
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setAssignMentorModalIntern(intern);
                                  setSelectedMentorIdToAssign(intern.mentorId || data.mentors[0]?.id || "");
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
                                  intern.mentorName
                                    ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                                    : "bg-[#FF5F38] hover:bg-[#E54D26] text-white"
                                }`}
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>{intern.mentorName ? "Change Mentor" : "Assign Mentor"}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 2: Mentors Directory */}
            {mentorSubTab === "mentors" && (
              <div className="overflow-hidden rounded-2xl border border-[#EADBD0] bg-white shadow-xs">
                <table className="w-full table-fixed text-left text-xs text-[#111827] border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black uppercase tracking-wider text-[#334E68]">
                      <th className="py-3 px-3 w-[26%]">Faculty Mentor</th>
                      <th className="py-3 px-3 w-[21%]">Contact Info</th>
                      <th className="py-3 px-3 w-[23%]">Department &amp; Domain</th>
                      <th className="py-3 px-3 w-[19%]">Mentored Interns</th>
                      <th className="py-3 px-3 w-[11%] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADBD0]/60">
                    {activeMentors.map((m) => {
                      const workloadPct = Math.min(100, Math.round((m.assignedCount / MAX_MENTOR_TEAMS) * 100));
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-start gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[#0A1628] text-white flex items-center justify-center font-black text-xs shrink-0">
                                {m.name?.charAt(0) || "M"}
                              </div>
                              <div className="min-w-0">
                                <div className="font-extrabold text-[#111827] text-xs truncate">{m.name}</div>
                                <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#FAF2EC] text-[#FF5F38] border border-[#EADBD0]">
                                  {m.designation || "Internship Guide"}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-mono text-slate-800 text-xs font-semibold truncate">{m.email}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">{m.id}</div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-slate-700 text-xs truncate">{m.department}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                              {m.expertise ? m.expertise.join(", ") : "Industry Mentorship"}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-[#FAF2EC] border border-[#EADBD0]">
                                {m.assignedCount}/{MAX_MENTOR_TEAMS} ({workloadPct}%)
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {m.assignedInterns.length > 0 ? (
                                m.assignedInterns.map((ir) => (
                                  <span
                                    key={ir.id}
                                    className="px-1.5 py-0.2 rounded bg-[#FAF2EC] border border-[#EADBD0] text-[#111827] text-[10px] font-bold font-mono"
                                  >
                                    {ir.internCode}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">No interns assigned</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setMentorSubTab("interns");
                                setMentorSearch(m.name);
                              }}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-[#111827] border border-[#EADBD0] transition cursor-pointer inline-flex items-center gap-1"
                            >
                              <Users className="w-3.5 h-3.5" /> Interns
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* SECTION 4: INTERNSHIP ANNOUNCEMENTS & NOTICE BOARD                    */}
      {/* ===================================================================== */}
      {activeTab === "announcements" && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                    <Megaphone className="w-3.5 h-3.5 text-amber-600" />
                    Internship Circulars
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Official Broadcast</span>
                </div>
                <h2 className="text-xl font-black text-[#111827] flex items-center gap-2 mt-1">
                  <Megaphone className="w-6 h-6 text-[#FF5F38]" /> Internship Announcements &amp; Notice Board
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  Broadcast offer letter submission deadlines, NOC formats, Review 1/2 schedules, and final internship report guidelines to 7th &amp; 8th semester students and mentors.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-center min-w-[85px]">
                  <div className="text-base font-black font-mono text-[#111827]">{announcementHistory.length}</div>
                  <div className="text-[10px] font-bold text-slate-500">Circulars</div>
                </div>
                <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-center min-w-[85px]">
                  <div className="text-base font-black font-mono text-emerald-700">2</div>
                  <div className="text-[10px] font-bold text-emerald-600">Semesters</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowComposeModal(true)}
                  className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-extrabold text-xs rounded-2xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Create Broadcast</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#EADBD0]">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-600" /> Internship Broadcast Log &amp; Delivery History
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  History of internship circulars, NOC templates, and review schedules dispatched
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search internship circulars..."
                    value={annHistorySearch}
                    onChange={(e) => setAnnHistorySearch(e.target.value)}
                    className="w-full bg-[#FAF2EC]/50 border border-[#EADBD0] rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-[#111827] outline-none"
                  />
                </div>
                <select
                  value={annFilterAudience}
                  onChange={(e) => setAnnFilterAudience(e.target.value)}
                  className="bg-[#FAF2EC] border border-[#EADBD0] rounded-xl px-3 py-1.5 text-xs font-bold text-[#111827] outline-none cursor-pointer"
                >
                  <option value="ALL">All Audiences</option>
                  <option value="SEM_7">7th Semester Interns</option>
                  <option value="SEM_8">8th Semester Interns</option>
                  <option value="MENTORS">Faculty Mentors</option>
                </select>
              </div>
            </div>

            <div className="border border-[#EADBD0] rounded-2xl bg-white shadow-2xs overflow-x-auto">
              <table className="w-full table-fixed text-left text-xs border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-mono font-extrabold text-[#111827] uppercase tracking-wider">
                    <th className="py-3 px-4 w-[34%]">Notice &amp; Subject</th>
                    <th className="py-3 px-3 w-[18%]">Target Audience</th>
                    <th className="py-3 px-3 w-[18%]">Delivery Channels</th>
                    <th className="py-3 px-3 w-[16%]">Broadcast Date</th>
                    <th className="py-3 px-4 w-[14%] text-right">Status &amp; Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EADBD0]/60">
                  {filteredAnnouncements.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF2EC]/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-[#111827] text-xs flex items-center gap-1.5 truncate">
                          <Megaphone className="w-3.5 h-3.5 text-[#FF5F38] shrink-0" />
                          <span className="truncate">{item.title.replace(/^[📢📅📋]\s*/, "")}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.message}</p>
                        {item.files && item.files.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-1.5">
                            {item.files.map((file, fIdx) => (
                              <button
                                key={fIdx}
                                type="button"
                                onClick={() => downloadFile(file)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FAF2EC] border border-[#EADBD0] text-[#111827] hover:text-[#FF5F38] rounded-md text-[10px] font-bold transition cursor-pointer"
                              >
                                <Paperclip className="w-2.5 h-2.5 text-[#FF5F38]" />
                                <span className="truncate max-w-[140px]">{file.name}</span>
                                <Download className="w-2.5 h-2.5 text-slate-400" />
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border bg-[#FAF2EC] text-[#111827] border-[#EADBD0] truncate max-w-full">
                          {item.recipients}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md w-fit">
                            <BellRing className="w-3 h-3" /> In-App ({item.inAppCount})
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-md w-fit">
                            <Mail className="w-3 h-3" /> Email ({item.emailCount})
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">{item.sentAt}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-bold">
                            ✓ {item.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedAnnouncementModal(item)}
                            className="px-2.5 py-1 bg-white border border-[#EADBD0] hover:border-[#FF5F38] text-slate-700 hover:text-[#FF5F38] rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3 text-[#FF5F38]" /> View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 5: INTERNSHIP STUDENT DOUBTS & QUERIES                        */}
      {/* ===================================================================== */}
      {activeTab === "queries" && (() => {
        const filteredQueries = internshipDoubts.filter((q) => {
          const matchesStatus = queryStatusFilter === "ALL" || q.status === queryStatusFilter;
          const s = querySearchTerm.toLowerCase();
          const matchesSearch =
            !s ||
            q.subject.toLowerCase().includes(s) ||
            q.studentName.toLowerCase().includes(s) ||
            q.teamName.toLowerCase().includes(s) ||
            q.studentEmail.toLowerCase().includes(s);
          return matchesStatus && matchesSearch;
        });
        const pendingCount = internshipDoubts.filter((q) => q.status === "PENDING").length;
        const resolvedCount = internshipDoubts.filter((q) => q.status === "RESOLVED").length;

        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase bg-sky-100 text-sky-800 border border-sky-200 flex items-center gap-1">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-sky-600" />
                      Internship Helpdesk
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Doubt Resolution</span>
                  </div>
                  <h2 className="text-xl font-black text-[#111827] flex items-center gap-2 mt-1">
                    <MessageSquareQuote className="w-6 h-6 text-[#FF5F38]" /> Internship Queries &amp; NOC Requests
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                    Respond to student inquiries regarding NOC letters, offer letter uploads, NDA report redactions, and Review 1/2 internship criteria.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-center min-w-[85px]">
                    <div className="text-base font-black font-mono text-[#111827]">{internshipDoubts.length}</div>
                    <div className="text-[10px] font-bold text-slate-500">Total Doubts</div>
                  </div>
                  <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-2xl text-center min-w-[85px]">
                    <div className="text-base font-black font-mono text-amber-700">{pendingCount}</div>
                    <div className="text-[10px] font-bold text-amber-600">Pending</div>
                  </div>
                  <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-center min-w-[85px]">
                    <div className="text-base font-black font-mono text-emerald-700">{resolvedCount}</div>
                    <div className="text-[10px] font-bold text-emerald-600">Resolved</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-[#EADBD0]">
                {["ALL", "PENDING", "RESOLVED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setQueryStatusFilter(st)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      queryStatusFilter === st ? "bg-[#FF5F38] text-white shadow-xs" : "text-slate-600 hover:text-[#111827]"
                    }`}
                  >
                    {st === "ALL" ? "All Doubts" : st === "PENDING" ? "Pending" : "Resolved"}
                  </button>
                ))}
              </div>

              <div className="relative max-w-xs w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search internship doubts..."
                  value={querySearchTerm}
                  onChange={(e) => setQuerySearchTerm(e.target.value)}
                  className="w-full bg-white border border-[#EADBD0] rounded-2xl pl-9 pr-4 py-2 text-xs text-[#111827] focus:outline-none focus:border-[#FF5F38]"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#EADBD0] bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#111827] border-collapse">
                  <thead>
                    <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-bold uppercase tracking-wider text-[#334E68]">
                      <th className="py-3.5 px-4">STUDENT &amp; COMPANY</th>
                      <th className="py-3.5 px-4">SUBJECT &amp; DOUBT</th>
                      <th className="py-3.5 px-4">SUBMITTED ON</th>
                      <th className="py-3.5 px-4">STATUS</th>
                      <th className="py-3.5 px-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADBD0]/60">
                    {filteredQueries.map((q) => {
                      const isPending = q.status === "PENDING";
                      return (
                        <tr key={q.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-[#0A1628] text-white flex items-center justify-center font-bold text-xs shrink-0">
                                {q.studentName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-extrabold text-[#111827] text-xs flex items-center gap-2">
                                  <span>{q.studentName}</span>
                                  <span className="text-[9px] font-mono font-bold bg-[#FAF2EC] text-[#FF5F38] px-1.5 py-0.5 rounded border border-[#EADBD0]">
                                    {q.studentRegNo}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#FF5F38] font-bold mt-0.5">{q.teamName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">{q.studentEmail}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 align-top max-w-sm">
                            <div className="font-extrabold text-[#111827] text-xs">{q.subject}</div>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{q.message}</p>
                          </td>
                          <td className="py-4 px-4 align-top whitespace-nowrap font-mono text-xs text-slate-600">
                            {new Date(q.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                          </td>
                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            {isPending ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold font-mono bg-amber-50 text-amber-700 border border-amber-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Pending
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Resolved
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedDoubtModal(q.id)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF5F38] hover:bg-[#E54D26] text-white transition inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <MessageSquareQuote className="w-3.5 h-3.5" /> View &amp; Reply
                              </button>
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => handleResolveDoubt(q.id)}
                                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FAF2EC] hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-[#EADBD0] transition cursor-pointer"
                                >
                                  Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* SECTION 6: INTERNSHIP REVIEW & MARKS (7TH & 8TH SEM DRILL-DOWN)       */}
      {/* ===================================================================== */}
      {activeTab === "marks" &&
        (!selectedMarksSem ? (
          <div className="space-y-6">
            <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                      <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
                      Internship Evaluation Hub
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Academic Year 2025–2026</span>
                  </div>
                  <h2 className="text-xl font-black text-[#111827] flex items-center gap-2 mt-1">
                    <BarChart3 className="w-6 h-6 text-[#FF5F38]" /> Internship Reviews &amp; Evaluation Marks
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                    Select an internship semester below to inspect faculty mentors, Review 1 (50M) &amp; Review 2 (50M) internship rubrics, and export official marksheets.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-center min-w-[75px]">
                    <div className="text-base font-black font-mono text-[#111827]">2</div>
                    <div className="text-[10px] font-bold text-slate-500">Semesters</div>
                  </div>
                  <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-center min-w-[75px]">
                    <div className="text-base font-black font-mono text-emerald-700">{activeMentors.length}</div>
                    <div className="text-[10px] font-bold text-emerald-600">Mentors</div>
                  </div>
                  <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-2xl text-center min-w-[75px]">
                    <div className="text-base font-black font-mono text-amber-700">{internshipRecords.length}</div>
                    <div className="text-[10px] font-bold text-amber-600">Interns</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {INTERNSHIP_MARKS_SEMESTERS.map((sem, idx) => {
                const count = internshipRecords.filter((r) => r.semester === sem.semKey).length;
                return (
                  <div
                    key={sem.id}
                    onClick={() => handleOpenMarksSem(sem.id)}
                    className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl rounded-3xl p-7 sm:p-8 lg:p-9 min-h-[380px] flex flex-col relative overflow-hidden transition-all duration-300 hover:-translate-y-1 cursor-pointer group"
                  >
                    <div
                      className={`absolute top-7 left-7 px-3.5 py-1.5 font-black text-sm sm:text-base rounded-xl ${
                        idx === 0 ? "bg-[#FF5F38]/10 text-[#FF5F38]" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      0{idx + 1}
                    </div>
                    <div className="absolute top-7 right-7">
                      <span className={`text-[11px] font-extrabold px-3 py-1 rounded-full border ${sem.badgeColor}`}>
                        {sem.badge}
                      </span>
                    </div>

                    <div className="flex justify-center mt-10 mb-8 relative">
                      <div className="absolute inset-0 bg-[#FF5F38]/10 blur-xl rounded-full" />
                      <span className="text-[88px] lg:text-[100px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110">
                        {sem.icon}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2.5">
                      <h3 className="text-xl sm:text-2xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                        {sem.name}
                      </h3>
                      <p className="text-sm sm:text-base font-bold text-slate-500">{sem.subtitle}</p>
                      <p className="text-sm text-slate-600 leading-relaxed min-h-[44px]">{sem.focus}</p>
                      <div className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-500">
                        <span className="font-bold text-[#111827] font-mono">{count} Active Interns</span>
                        <span>•</span>
                        <span className="text-emerald-700 font-bold">Review 1 &amp; 2 (100M Total)</span>
                      </div>
                    </div>

                    <div className="mt-7 pt-5 border-t border-[#EADBD0]/60 flex items-center justify-between text-[#FF5F38] font-bold text-sm sm:text-base">
                      <span>Open {sem.shortName} Internship Marks</span>
                      <div className="w-10 h-10 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover:bg-[#FF5F38] group-hover:text-white transition-colors">
                        <ChevronRight className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Breadcrumb Header */}
            <div className="bg-white border border-[#EADBD0] rounded-3xl p-5 shadow-xs space-y-3">
              <button
                onClick={handleBackToAllMarksSem}
                className="px-3.5 py-1.5 bg-[#FAF2EC] hover:bg-[#FF5F38] text-[#111827] hover:text-white text-xs font-bold rounded-xl border border-[#EADBD0] transition inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Internship Semesters
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EADBD0]/60">
                <nav className="flex items-center gap-1.5 text-xs font-bold text-slate-500 flex-wrap">
                  <button onClick={handleBackToAllMarksSem} className="hover:text-[#FF5F38] cursor-pointer">
                    Internship Semesters
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <button
                    onClick={() => {
                      setSelectedMarksMentor(null);
                      setSelectedMarksReviewPhase(null);
                    }}
                    className={`hover:text-[#FF5F38] cursor-pointer ${!selectedMarksMentor ? "text-[#FF5F38] font-black" : ""}`}
                  >
                    {selectedMarksSem}
                  </button>
                  {selectedMarksMentor && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <button
                        onClick={() => setSelectedMarksReviewPhase(null)}
                        className={`hover:text-[#FF5F38] cursor-pointer ${!selectedMarksReviewPhase ? "text-[#FF5F38] font-black" : ""}`}
                      >
                        Mentor: {selectedMarksMentor.name}
                      </button>
                    </>
                  )}
                  {selectedMarksReviewPhase && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[#FF5F38] font-black bg-[#FF5F38]/10 px-2 py-0.5 rounded-md border border-[#FF5F38]/20">
                        {selectedMarksReviewPhase} Sheet
                      </span>
                    </>
                  )}
                </nav>

                {selectedMarksReviewPhase && (
                  <button
                    onClick={() => handleDownloadInternshipSheet(selectedMarksSem, selectedMarksMentor, selectedMarksReviewPhase)}
                    className="px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Sheet (.CSV)
                  </button>
                )}
              </div>
            </div>

            {/* Level 4: Official Evaluation Rubric Sheet */}
            {selectedMarksReviewPhase && selectedMarksMentor ? (
              (() => {
                const sheetRows = getInternshipSheetData(selectedMarksSem, selectedMarksMentor, selectedMarksReviewPhase);
                const isPhase1 = selectedMarksReviewPhase === "Review 1";
                const avgScore =
                  sheetRows.length > 0
                    ? (sheetRows.reduce((acc, r) => acc + r.totalMarks, 0) / sheetRows.length).toFixed(1)
                    : "0";
                const highestScore = sheetRows.length > 0 ? Math.max(...sheetRows.map((r) => r.totalMarks)) : 0;

                return (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-white to-[#FAF2EC] border border-[#EADBD0] rounded-3xl p-6 shadow-sm">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {selectedMarksSem}
                            </span>
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
                              {selectedMarksReviewPhase} ({isPhase1 ? "CIA • 50M" : "ESE • 50M"})
                            </span>
                          </div>
                          <h2 className="text-xl font-extrabold text-[#111827] mt-1">{selectedMarksMentor.name}</h2>
                          <p className="text-xs text-slate-500">
                            {selectedMarksMentor.department} • {selectedMarksMentor.email}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedMarksReviewPhase(null)}
                            className="px-4 py-2 bg-white border border-[#EADBD0] text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <ChevronLeft className="w-4 h-4 text-[#FF5F38]" /> Back to Reviews
                          </button>
                          <button
                            onClick={() => handleDownloadInternshipSheet(selectedMarksSem, selectedMarksMentor, selectedMarksReviewPhase)}
                            className="px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold rounded-xl shadow-md cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Download className="w-4 h-4" /> Export CSV
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-[#EADBD0]">
                        <div className="bg-white p-3 rounded-2xl border border-[#EADBD0] text-center">
                          <div className="text-xl font-black font-mono text-[#111827]">{sheetRows.length}</div>
                          <div className="text-[11px] font-bold text-slate-500">Evaluated Interns</div>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-[#EADBD0] text-center">
                          <div className="text-xl font-black font-mono text-indigo-700">{avgScore} / 50</div>
                          <div className="text-[11px] font-bold text-slate-500">Cohort Average</div>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-[#EADBD0] text-center">
                          <div className="text-xl font-black font-mono text-emerald-700">{highestScore} / 50</div>
                          <div className="text-[11px] font-bold text-slate-500">Highest Score</div>
                        </div>
                        <div className="bg-white p-3 rounded-2xl border border-[#EADBD0] text-center">
                          <div className="text-xl font-black font-mono text-amber-700">50 Marks</div>
                          <div className="text-[11px] font-bold text-slate-500">Phase Max</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-extrabold text-[#111827] uppercase tracking-wider">
                            <th className="py-3 px-3">#</th>
                            <th className="py-3 px-3">Intern &amp; USN</th>
                            <th className="py-3 px-3">Company &amp; Role</th>
                            <th className="py-3 px-3">Faculty Mentor</th>
                            {(isPhase1 ? INTERNSHIP_REVIEW1_CRITERIA : INTERNSHIP_REVIEW2_CRITERIA).map((c) => (
                              <th key={c.key} className="py-3 px-2 text-center">
                                {c.title.split(" ")[0]} ({c.maxMarks})
                              </th>
                            ))}
                            <th className="py-3 px-3 text-center">Total (50)</th>
                            <th className="py-3 px-3 text-center">Status</th>
                            <th className="py-3 px-3">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {sheetRows.map((row) => (
                            <tr key={row.id} className="hover:bg-[#FAF2EC]/40 transition">
                              <td className="py-3.5 px-3 font-mono font-bold text-slate-400">{row.slNo}</td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <div className="font-extrabold text-[#111827]">{row.studentName}</div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  {row.registerNo} • {row.internCode}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 min-w-[180px]">
                                <div className="font-bold text-[#111827]">{row.companyName}</div>
                                <div className="text-[11px] text-slate-500">
                                  {row.roleTitle} ({row.workMode})
                                </div>
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">{row.mentorName}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold">{row.c1}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold">{row.c2}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold">{row.c3}</td>
                              <td className="py-3.5 px-3 text-center">
                                <span className="font-mono font-black text-sm text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200">
                                  {row.totalMarks}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    row.status === "Submitted"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-[11px] text-slate-600 max-w-[220px]">{row.remarks}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()
            ) : selectedMarksMentor ? (
              /* Level 3: Choose Review 1 (CIA) or Review 2 (ESE) */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    phase: "Review 1",
                    title: "Review 1 (CIA — 50 Marks)",
                    subtitle: "Offer Letter Verification, Company Onboarding & Weekly Log",
                    criteria: INTERNSHIP_REVIEW1_CRITERIA,
                  },
                  {
                    phase: "Review 2",
                    title: "Review 2 (ESE — 50 Marks)",
                    subtitle: "Technical Deliverables, Industry Mentor Feedback & Final Viva",
                    criteria: INTERNSHIP_REVIEW2_CRITERIA,
                  },
                ].map((card) => (
                  <div
                    key={card.phase}
                    onClick={() => setSelectedMarksReviewPhase(card.phase)}
                    className="bg-white border-2 border-[#EADBD0] hover:border-[#FF5F38] rounded-3xl p-6 shadow-sm hover:shadow-lg transition cursor-pointer group space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] text-xs font-extrabold">
                        {card.phase}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-500">Max: 50 Marks</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-[#111827] group-hover:text-[#FF5F38] transition">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">{card.subtitle}</p>
                    </div>
                    <div className="space-y-1.5 bg-[#FAF2EC] p-3.5 rounded-2xl border border-[#EADBD0]/60 text-xs">
                      {card.criteria.map((c) => (
                        <div key={c.key} className="flex items-center justify-between">
                          <span className="text-slate-700 font-medium">{c.title}</span>
                          <span className="font-mono font-bold text-[#111827]">{c.maxMarks}M</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-[#FF5F38] pt-2 border-t border-[#EADBD0]/60">
                      <span>Open {card.phase} Evaluation Sheet</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Level 2: Faculty Mentors List for Selected Semester */
              <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-[#111827]">{selectedMarksSem} — Faculty Mentors</h3>
                    <p className="text-xs text-slate-500">Select a faculty mentor to inspect Review 1 &amp; Review 2 internship marks</p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter faculty mentor..."
                      value={marksMentorSearch}
                      onChange={(e) => setMarksMentorSearch(e.target.value)}
                      className="w-full bg-[#FAF2EC] border border-[#EADBD0] rounded-xl pl-8 pr-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#EADBD0] rounded-2xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-extrabold uppercase tracking-wider text-[#334E68]">
                        <th className="py-3 px-4">Faculty Mentor</th>
                        <th className="py-3 px-3">Department</th>
                        <th className="py-3 px-3">Interns</th>
                        <th className="py-3 px-3">Review 1 (50M)</th>
                        <th className="py-3 px-3">Review 2 (50M)</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBD0]/60">
                      {getMentorsForMarksSem(selectedMarksSem)
                        .filter((r) => !marksMentorSearch || r.name.toLowerCase().includes(marksMentorSearch.toLowerCase()))
                        .map((mentor) => (
                          <tr
                            key={mentor.id}
                            onClick={() => {
                              setSelectedMarksMentor(mentor);
                              setSelectedMarksReviewPhase(null);
                            }}
                            className="hover:bg-slate-50/80 transition cursor-pointer group"
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-extrabold text-[#111827] group-hover:text-[#FF5F38]">{mentor.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">{mentor.email}</div>
                            </td>
                            <td className="py-3.5 px-3 text-slate-700 font-semibold">{mentor.department}</td>
                            <td className="py-3.5 px-3 font-mono font-bold">{mentor.assignedInternsCount} Interns</td>
                            <td className="py-3.5 px-3">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {mentor.review1Status}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {mentor.review2Status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-xs font-bold rounded-xl border border-[#EADBD0] transition cursor-pointer"
                              >
                                Select &amp; View <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}

      {/* ===================================================================== */}
      {/* SECTION 7: INTERNSHIP COORDINATOR PROFILE TAB                         */}
      {/* ===================================================================== */}
      {activeTab === "profile" && (
        <div className="w-full max-w-[1440px] mx-auto space-y-6 pb-12 animate-fadeIn font-sans text-[#111827]">
          <div className="bg-white border border-[#EADBD0] rounded-3xl p-8 sm:p-10 shadow-sm relative text-center overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[#FFDAC5]/50 to-transparent pointer-events-none" />

            <div className="absolute top-6 right-6 z-20">
              {!isEditingProfile ? (
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(true)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-[#0B2E26] font-bold text-xs sm:text-sm rounded-xl border border-[#EADBD0] shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#FF5F38]" /> Edit Profile
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleProfileSave}
                    className="px-4 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
              )}
            </div>

            <div className="relative mx-auto w-32 h-32 sm:w-36 sm:h-36 z-10 mt-2">
              <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden ring-4 ring-[#FF5F38]/20 bg-[#0A1628] flex items-center justify-center mx-auto text-white font-black text-3xl">
                {profileForm.fullName
                  .split(" ")
                  .filter(Boolean)
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase() || "IC"}
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#111827] mt-5 relative z-10 tracking-tight">
              {profileForm.fullName}
            </h1>
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 mt-1 relative z-10 font-mono">
              <Mail className="w-4 h-4 text-[#FF5F38]" />
              <span>{profileForm.email}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
                <Briefcase className="w-3.5 h-3.5" />
                <span>{profileForm.designation}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span>Emp ID: {profileForm.employeeId}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{profileForm.department}</span>
              </span>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-6">
            <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
                <div className="w-8 h-8 rounded-xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#111827]">Internship Coordination Credentials</h2>
                  <p className="text-xs text-slate-500">Institutional placement &amp; internship review oversight appointment</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Employee ID</label>
                  <input
                    type="text"
                    disabled
                    value={profileForm.employeeId}
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Official Email</label>
                  <input
                    type="email"
                    disabled={!isEditingProfile}
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-mono font-semibold disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Department</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Designation</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    value={profileForm.designation}
                    onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Office / Placement Cell Location</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    value={profileForm.officeLocation}
                    onChange={(e) => setProfileForm({ ...profileForm, officeLocation: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#111827]">Internship Oversight &amp; Cohort Scope</h2>
                  <p className="text-xs text-slate-500">Industry onboarding, offer verification, and 2-phase viva evaluation sign-off</p>
                </div>
              </div>

              <input
                type="text"
                disabled={!isEditingProfile}
                value={profileForm.academicDuties}
                onChange={(e) => setProfileForm({ ...profileForm, academicDuties: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold disabled:opacity-85"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                  <span className="text-xs font-bold text-slate-600">7th Semester Cohort</span>
                  <div className="font-mono font-black text-sm text-[#FF5F38] mt-1">Offer Verification &amp; Review 1/2</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                  <span className="text-xs font-bold text-slate-600">8th Semester Cohort</span>
                  <div className="font-mono font-black text-sm text-[#FF5F38] mt-1">Full-Time Internships &amp; Final Viva</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                  <span className="text-xs font-bold text-slate-600">Compliance &amp; NOCs</span>
                  <div className="font-mono font-black text-sm text-[#0B2E26] mt-1">Industry Appraisal &amp; Reports</div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: INTERNSHIP DETAILS, OFFER LETTER & REPORT VERIFICATION         */}
      {/* ===================================================================== */}
      {selectedInternModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#FF5F38]">
                  {selectedInternModal.internCode} • {selectedInternModal.semesterLabel}
                </span>
                <h3 className="text-base font-extrabold text-[#111827]">
                  {selectedInternModal.studentName} ({selectedInternModal.registerNo})
                </h3>
              </div>
              <button
                onClick={() => setSelectedInternModal(null)}
                className="text-slate-400 hover:text-[#111827] font-bold text-xs cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] space-y-1.5">
                <div className="font-extrabold text-sm text-[#111827]">
                  {selectedInternModal.companyName} — {selectedInternModal.roleTitle}
                </div>
                <div className="text-slate-600">
                  Mode: <strong>{selectedInternModal.workMode}</strong> • Duration:{" "}
                  <span className="font-mono">
                    {selectedInternModal.startDate} to {selectedInternModal.endDate}
                  </span>
                </div>
                <div className="text-slate-600">
                  Industry Mentor: <strong>{selectedInternModal.industryMentor}</strong> • Faculty Mentor:{" "}
                  <strong className="text-emerald-700">{selectedInternModal.mentorName || "Unassigned"}</strong>
                </div>
              </div>

              {/* Offer Letter Box */}
              <div className="p-4 rounded-2xl border border-[#EADBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase text-slate-400">Offer Letter</div>
                  <div className="font-bold text-[#111827] mt-0.5">
                    {selectedInternModal.offerLetter
                      ? `${selectedInternModal.offerLetter.name} (${selectedInternModal.offerLetter.size})`
                      : "Not uploaded yet"}
                  </div>
                </div>
                {selectedInternModal.offerLetter && (
                  <button
                    type="button"
                    onClick={() => handleToggleOfferVerified(selectedInternModal)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                      selectedInternModal.offerVerified
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-[#FF5F38] hover:bg-[#E54D26] text-white"
                    }`}
                  >
                    {selectedInternModal.offerVerified ? "✓ Offer Verified" : "Verify Offer Letter"}
                  </button>
                )}
              </div>

              {/* Review 1 & Review 2 Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-100">
                  <div className="text-base font-extrabold font-mono">{selectedInternModal.review1Total ?? 0} / 50</div>
                  <div className="text-[10px] font-bold">Review 1 (CIA)</div>
                </div>
                <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-100">
                  <div className="text-base font-extrabold font-mono">{selectedInternModal.review2Total ?? 0} / 50</div>
                  <div className="text-[10px] font-bold">Review 2 (ESE)</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF2EC] text-[#111827] border border-[#EADBD0]">
                  <div className="text-base font-extrabold font-mono text-[#FF5F38]">
                    {(selectedInternModal.review1Total ?? 0) + (selectedInternModal.review2Total ?? 0)} / 100
                  </div>
                  <div className="text-[10px] font-bold">Composite Score</div>
                </div>
              </div>

              {/* Final Report Box */}
              <div className="p-4 rounded-2xl border border-[#EADBD0] bg-[#FAF2EC]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-[#111827]">
                    {selectedInternModal.reportTitle || "Final Internship Project Report"}
                  </div>
                  {selectedInternModal.finalReportFile && (
                    <button
                      type="button"
                      disabled={selectedInternModal.finalReportVerified}
                      onClick={() => handleVerifyFinalInternshipReport(selectedInternModal)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                        selectedInternModal.finalReportVerified
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-default"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      }`}
                    >
                      {selectedInternModal.finalReportVerified ? "✓ Report Verified" : "Verify Final Report"}
                    </button>
                  )}
                </div>
                <p className="text-slate-600">
                  {selectedInternModal.reportSummary ||
                    (selectedInternModal.finalReportFile
                      ? `Attached: ${selectedInternModal.finalReportFile.name}`
                      : "Student has not submitted their final internship report yet.")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: ASSIGN INTERNSHIP MENTOR                                       */}
      {/* ===================================================================== */}
      {assignMentorModalIntern && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827]">Assign Faculty Internship Mentor</h3>
                <p className="text-[10px] text-slate-500 font-mono">
                  {assignMentorModalIntern.studentName} • {assignMentorModalIntern.companyName}
                </p>
              </div>
              <button onClick={() => setAssignMentorModalIntern(null)} className="text-slate-400 hover:text-[#111827] font-bold text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {(data.mentors || []).map((m) => {
                const count = getMentorInternCount(m, assignMentorModalIntern);
                const full = count >= MAX_MENTOR_TEAMS;
                const selected = selectedMentorIdToAssign === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => !full && setSelectedMentorIdToAssign(m.id)}
                    className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                      full
                        ? "bg-rose-50/70 border-rose-200 opacity-60 cursor-not-allowed"
                        : selected
                        ? "bg-emerald-50 border-emerald-500 cursor-pointer"
                        : "bg-white hover:bg-slate-50 border-[#EADBD0] cursor-pointer"
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-[#111827]">{m.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {m.department} • {count}/{MAX_MENTOR_TEAMS} interns
                      </div>
                    </div>
                    {selected && !full && <Check className="w-4 h-4 text-emerald-600" />}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EADBD0]">
              <button
                type="button"
                onClick={() => setAssignMentorModalIntern(null)}
                className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAssignMentor}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm Mentor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CREATE INTERNSHIP ANNOUNCEMENT                                 */}
      {/* ===================================================================== */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-[#EADBD0]">
              <div>
                <h3 className="text-base font-black text-[#111827]">Create Internship Broadcast</h3>
                <p className="text-[11px] text-slate-500">Dispatch internship circulars to In-App notifications &amp; Email</p>
              </div>
              <button
                type="button"
                onClick={() => setShowComposeModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendAnnouncement();
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-7">
                  <label className="block font-bold text-[#111827] mb-1">Circular Subject *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 8th Semester Internship Review 2 & Final Report Schedule"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    className="w-full bg-[#FAF2EC]/50 border border-[#EADBD0] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-bold text-[#111827] mb-1">Target Cohort *</label>
                  <select
                    value={annRecipients}
                    onChange={(e) => setAnnRecipients(e.target.value)}
                    className="w-full bg-[#FAF2EC]/50 border border-[#EADBD0] rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="ALL">All Internship Students &amp; Faculty</option>
                    <option value="SEM_7">7th Semester Internship Cohort</option>
                    <option value="SEM_8">8th Semester Internship Cohort</option>
                    <option value="STUDENTS">All Internship Students</option>
                    <option value="MENTORS">Faculty Internship Mentors</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#111827] mb-1">Message Body *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Write internship circular instructions, offer verification dates, or viva guidelines..."
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  className="w-full bg-[#FAF2EC]/50 border border-[#EADBD0] rounded-xl p-3 text-xs outline-none"
                />
              </div>

              <div>
                <label className="group flex items-center gap-3 p-3 border-2 border-dashed border-[#EADBD0] hover:border-[#FF5F38] rounded-2xl bg-[#FAF2EC]/40 cursor-pointer">
                  <input type="file" multiple onChange={handleAnnFileChange} className="sr-only" />
                  <UploadCloud className="w-5 h-5 text-[#FF5F38]" />
                  <span className="font-bold text-[#111827]">Attach NOC Form / Rubric / Schedule</span>
                </label>
                {annFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {annFiles.map((f) => (
                      <div key={f.id} className="flex items-center justify-between p-2 bg-[#FAF2EC] rounded-xl text-xs">
                        <span className="font-bold truncate">{f.name} ({f.sizeFormatted})</span>
                        <button
                          type="button"
                          onClick={() => setAnnFiles((prev) => prev.filter((x) => x.id !== f.id))}
                          className="text-rose-600 font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#EADBD0]">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="checkbox" checked={annSendInApp} onChange={(e) => setAnnSendInApp(e.target.checked)} />
                    In-App Bell
                  </label>
                  <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                    <input type="checkbox" checked={annSendEmail} onChange={(e) => setAnnSendEmail(e.target.checked)} />
                    Email Dispatch
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowComposeModal(false)}
                    className="px-3.5 py-2 bg-slate-100 rounded-xl font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!annTitle || !annMessage) {
                        showToast("Enter title and message first", "error");
                        return;
                      }
                      setShowPreviewModal(true);
                    }}
                    className="px-3.5 py-2 bg-white border border-[#EADBD0] rounded-xl font-bold cursor-pointer"
                  >
                    Preview
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingAnn}
                    className="px-5 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-extrabold rounded-xl cursor-pointer"
                  >
                    {isSendingAnn ? "Broadcasting..." : "Broadcast"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW ANNOUNCEMENT */}
      {selectedAnnouncementModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EADBD0] pb-3">
              <div>
                <span className="text-[10px] font-mono text-[#FF5F38] font-bold">{selectedAnnouncementModal.id}</span>
                <h3 className="text-base font-black text-[#111827]">
                  {selectedAnnouncementModal.title.replace(/^[📢📅📋]\s*/, "")}
                </h3>
              </div>
              <button onClick={() => setSelectedAnnouncementModal(null)} className="text-slate-400 font-bold text-xs cursor-pointer">
                ✕
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] text-xs text-slate-800 whitespace-pre-wrap">
              {selectedAnnouncementModal.message}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setSelectedAnnouncementModal(null)}
                className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW ANNOUNCEMENT */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3">
              <h3 className="text-sm font-extrabold text-[#111827]">Announcement Preview</h3>
              <button onClick={() => setShowPreviewModal(false)} className="text-xs font-bold text-slate-400 cursor-pointer">
                ✕
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-xs space-y-2">
              <div className="font-extrabold text-sm">📢 {annTitle}</div>
              <div className="whitespace-pre-wrap text-slate-700">{annMessage}</div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowPreviewModal(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold cursor-pointer">
                Edit
              </button>
              <button
                onClick={handleSendAnnouncement}
                disabled={isSendingAnn}
                className="px-5 py-2 bg-[#FF5F38] text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm &amp; Broadcast
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: STUDENT DOUBT VIEW & REPLY */}
      {selectedDoubtModal && (() => {
        const selectedQuery = internshipDoubts.find((q) => q.id === selectedDoubtModal);
        if (!selectedQuery) return null;
        const replyText = queryReplyTexts[selectedQuery.id] || "";
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl border border-[#EADBD0] shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="p-5 border-b border-[#EADBD0] bg-[#FAF2EC] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[#111827]">Internship Doubt Details</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{selectedQuery.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDoubtModal(null)}
                  className="w-8 h-8 rounded-xl bg-white border border-[#EADBD0] text-slate-400 hover:text-[#111827] font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0]">
                  <div className="font-extrabold text-sm text-[#111827]">
                    {selectedQuery.studentName} ({selectedQuery.studentRegNo})
                  </div>
                  <div className="text-[11px] text-[#FF5F38] font-bold">{selectedQuery.teamName}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                  <div className="font-black text-[#111827] mb-1">{selectedQuery.subject}</div>
                  <p className="text-slate-700 leading-relaxed">{selectedQuery.message}</p>
                </div>
                {selectedQuery.replies?.map((rep, i) => (
                  <div key={i} className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-100">
                    <div className="font-extrabold text-emerald-900">
                      {rep.responderName} ({rep.responderRole})
                    </div>
                    <p className="text-slate-700 mt-1">{rep.message}</p>
                  </div>
                ))}
                <textarea
                  rows={3}
                  placeholder="Write official internship guidance or NOC instructions..."
                  value={replyText}
                  onChange={(e) => setQueryReplyTexts((prev) => ({ ...prev, [selectedQuery.id]: e.target.value }))}
                  className="w-full bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl p-3 text-xs outline-none"
                />
              </div>
              <div className="p-4 border-t border-[#EADBD0] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDoubtModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleSendDoubtReply(selectedQuery.id)}
                  disabled={!replyText.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#FF5F38] hover:bg-[#E54D26] text-white disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Send Reply
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
