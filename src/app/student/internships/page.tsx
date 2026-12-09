"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import {
  ArrowLeft,
  Award,
  BarChart,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  Lock,
  Presentation,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
} from "lucide-react";

import {
  InternshipSemKey,
  UploadedFileMeta,
  SemesterInternshipData,
  InternshipsStore,
  createEmptySemesterInternship,
  loadStudentInternshipStore,
  saveStudentInternshipStore,
  dataUrlToBlobUrl,
} from "@/lib/internshipStore";

const SEMESTER_CARDS: {
  key: InternshipSemKey;
  badgeNum: string;
  badgeStyle: string;
  glowBg: string;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
}[] = [
  {
    key: "7th",
    badgeNum: "01",
    badgeStyle: "bg-[#FF5F38]/10 text-[#FF5F38]",
    glowBg: "bg-yellow-400/20",
    emoji: "💼",
    title: "7th Semester",
    subtitle: "Industry Internship & Offer Onboarding",
    description:
      "Register your student & internship company details, upload your official offer letter, complete 2 review evaluations, and submit your final internship project report.",
  },
  {
    key: "8th",
    badgeNum: "02",
    badgeStyle: "bg-slate-100 text-slate-600",
    glowBg: "bg-slate-400/10",
    emoji: "🏢",
    title: "8th Semester",
    subtitle: "Final Semester Internship & Report",
    description:
      "Submit your final semester company internship details & offer letter, attend 2 mandatory review evaluations (Review 1 & Review 2), and upload your final internship project report.",
  },
];

type ReviewDocumentFieldKey =
  | "review1InterimReportFile"
  | "review1PptFile"
  | "review2EvalSheetFile"
  | "review2ReportFile"
  | "review2PptFile";

const REVIEW_PHASES: {
  key: "review1" | "review2";
  title: string;
  badge: string;
  subtitle: string;
  items: { id: number; title: string; marks: number; icon: React.ComponentType<{ className?: string }> }[];
  documents: { fieldKey: ReviewDocumentFieldKey; label: string; accept: string; hint: string }[];
}[] = [
  {
    key: "review1",
    title: "Review 1 (CIA)",
    badge: "125 Marks",
    subtitle: "Interim Report & Industry Assessment",
    items: [
      { id: 1, title: "Interim Report", marks: 50, icon: FileCheck2 },
      { id: 2, title: "Industry Assessment", marks: 75, icon: Building2 },
    ],
    documents: [
      { fieldKey: "review1InterimReportFile", label: "Interim Report", accept: ".pdf,.doc,.docx", hint: "PDF / DOCX" },
      { fieldKey: "review1PptFile", label: "PPT", accept: ".ppt,.pptx,.pdf", hint: "PPT / PPTX / PDF" },
    ],
  },
  {
    key: "review2",
    title: "Review 2 (ESE)",
    badge: "125 Marks",
    subtitle: "Internship Final Report & Viva Voce",
    items: [
      { id: 1, title: "Internship Final Report", marks: 75, icon: FileText },
      { id: 2, title: "Viva Voce", marks: 50, icon: Presentation },
    ],
    documents: [
      {
        fieldKey: "review2EvalSheetFile",
        label: "Company Evaluation Sheet",
        accept: ".pdf,.doc,.docx,.png,.jpg,.jpeg",
        hint: "PDF / DOCX / Image",
      },
      { fieldKey: "review2ReportFile", label: "Report", accept: ".pdf,.doc,.docx", hint: "PDF / DOCX" },
      { fieldKey: "review2PptFile", label: "PPT", accept: ".ppt,.pptx,.pdf", hint: "PPT / PPTX / PDF" },
    ],
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function StudentInternshipsPage() {
  const { user } = useAuth();
  const { showToast } = useNotification();

  const defaultName = user?.name || "";
  const defaultRegNo = user?.studentProfile?.rollNumber || "";
  const defaultPhone = user?.phoneNumber || user?.studentProfile?.phoneNumber || "";
  const studentEmail = user?.email || "default";

  const [selectedSem, setSelectedSem] = useState<InternshipSemKey | null>(null);
  const [store, setStore] = useState<InternshipsStore>(() => ({
    "7th": createEmptySemesterInternship(defaultName, defaultRegNo, defaultPhone),
    "8th": createEmptySemesterInternship(defaultName, defaultRegNo, defaultPhone),
  }));
  const [hydrated, setHydrated] = useState(false);

  // Load persisted data for current student & sync with Mentor evaluations
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncStore = () => {
      setStore(loadStudentInternshipStore(studentEmail, defaultName, defaultRegNo, defaultPhone));
    };
    syncStore();
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.includes("nexus_student_internships_v2")) {
        syncStore();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") syncStore();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("nexus-internship-updated", syncStore);
    window.addEventListener("focus", syncStore);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("nexus-internship-updated", syncStore);
      window.removeEventListener("focus", syncStore);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [studentEmail, defaultName, defaultRegNo, defaultPhone]);

  const updateCurrentSem = (updater: (prev: SemesterInternshipData) => SemesterInternshipData) => {
    if (!selectedSem) return;
    setStore((prev) => {
      const next = {
        ...prev,
        [selectedSem]: updater(prev[selectedSem]),
      };
      if (hydrated) {
        saveStudentInternshipStore(studentEmail, next);
      }
      return next;
    });
  };

  const currentData = selectedSem ? store[selectedSem] : null;

  const currentProgress = useMemo(() => {
    if (!currentData) return { percent: 0, steps: [] };
    const step1Done = Boolean(
      currentData.studentName.trim() && currentData.companyName.trim() && currentData.offerLetter
    );
    const step2Done = currentData.review1Completed;
    const step3Done = currentData.review2Completed;
    const step4Done = currentData.finalReportSubmitted;

    const steps = [
      { id: 1, title: "Company & Offer", isDone: step1Done },
      { id: 2, title: "Review 1 (CIA)", isDone: step2Done },
      { id: 3, title: "Review 2 (ESE)", isDone: step3Done },
      { id: 4, title: "Final Report", isDone: step4Done },
    ];
    const doneCount = steps.filter((s) => s.isDone).length;
    return {
      percent: Math.round((doneCount / steps.length) * 100),
      steps,
    };
  }, [currentData]);

  const readFileAsDataUrl = (file: File): Promise<string | undefined> =>
    new Promise((resolve) => {
      if (file.size > 3 * 1024 * 1024) {
        resolve(undefined);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });

  const handleOpenUploadedFile = (file: UploadedFileMeta | null) => {
    if (!file?.dataUrl) {
      showToast("Please replace/re-upload the file once so it can be opened directly.", "info");
      return;
    }
    const blobUrl = dataUrlToBlobUrl(file.dataUrl);
    if (blobUrl) {
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleOfferLetterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    const meta: UploadedFileMeta = {
      name: file.name,
      size: formatFileSize(file.size),
      uploadedAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      mimeType: file.type,
      ...(dataUrl ? { dataUrl } : {}),
    };
    updateCurrentSem((prev) => ({
      ...prev,
      offerLetter: meta,
      detailsSaved: true,
    }));
    showToast(`Offer letter "${file.name}" attached successfully!`, "success");
    e.target.value = "";
  };

  const handleSaveRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentData) return;
    if (!currentData.studentName.trim() || !currentData.companyName.trim()) {
      showToast("Please enter your name and internship company name.", "error");
      return;
    }
    if (!currentData.offerLetter) {
      showToast("Please upload your internship offer letter.", "error");
      return;
    }
    updateCurrentSem((prev) => ({ ...prev, detailsSaved: true }));
    showToast(`${selectedSem} Semester internship details & offer letter saved!`, "success");
  };

  const handleCompleteReview = (reviewKey: "review1" | "review2") => {
    if (!currentData) return;
    if (!currentData.offerLetter || !currentData.companyName.trim()) {
      showToast("Please save your company details and offer letter first.", "error");
      return;
    }
    const timestamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    if (reviewKey === "review1") {
      updateCurrentSem((prev) => ({
        ...prev,
        review1Completed: true,
        review1CompletedAt: timestamp,
      }));
      showToast("Review 1 (CIA) marked as completed!", "success");
    } else {
      if (!currentData.review1Completed) {
        showToast("Please complete Review 1 before completing Review 2.", "error");
        return;
      }
      updateCurrentSem((prev) => ({
        ...prev,
        review2Completed: true,
        review2CompletedAt: timestamp,
      }));
      showToast("Review 2 (ESE) completed! Final Phase Internship Project Report is now unlocked.", "success");
    }
  };

  const handleFinalReportFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    const meta: UploadedFileMeta = {
      name: file.name,
      size: formatFileSize(file.size),
      uploadedAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      mimeType: file.type,
      ...(dataUrl ? { dataUrl } : {}),
    };
    updateCurrentSem((prev) => ({
      ...prev,
      finalReportFile: meta,
    }));
    showToast(`Internship project report "${file.name}" attached!`, "success");
    e.target.value = "";
  };

  const handleReviewDocUpload = async (
    fieldKey: ReviewDocumentFieldKey,
    label: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    const meta: UploadedFileMeta = {
      name: file.name,
      size: formatFileSize(file.size),
      uploadedAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      mimeType: file.type,
      ...(dataUrl ? { dataUrl } : {}),
    };
    updateCurrentSem((prev) => ({
      ...prev,
      [fieldKey]: meta,
    }));
    showToast(`${label} "${file.name}" uploaded successfully!`, "success");
    e.target.value = "";
  };

  const handleSubmitFinalReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentData) return;
    if (!currentData.review1Completed || !currentData.review2Completed) {
      showToast("Complete both Review 1 and Review 2 before submitting the final internship report.", "error");
      return;
    }
    if (!currentData.reportTitle.trim() || !currentData.finalReportFile) {
      showToast("Please enter a report title and upload your internship project report.", "error");
      return;
    }
    const timestamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    updateCurrentSem((prev) => ({
      ...prev,
      finalReportSubmitted: true,
      finalReportSubmittedAt: timestamp,
    }));
    showToast(`${selectedSem} Semester Final Internship Project Report submitted!`, "success");
  };

  /* ========================================================================= */
  /* VIEW 1: 7TH & 8TH SEMESTER INTERNSHIP CARDS OVERVIEW                      */
  /* ========================================================================= */
  if (!selectedSem || !currentData) {
    return (
      <div className="space-y-8 animate-fadeIn max-w-[1600px] mx-auto pb-24 font-serif">
        {/* Top Hero Banner (Matches Student Dashboard Warm Peach Aesthetics) */}
        <div className="relative overflow-hidden p-7 sm:p-9 lg:p-10 rounded-[28px] bg-gradient-to-r from-[#FADCC7] via-[#FFF3EB] to-[#FFECD9] border border-[#FF5F38]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm">
          <div className="absolute top-5 right-14 w-3 h-3 rounded-full bg-[#FF5F38]/70" />
          <div className="absolute -bottom-3 left-20 w-8 h-8 rounded-full bg-[#FF5F38]/25" />

          <div className="flex items-start sm:items-center gap-5 relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center font-black shrink-0 shadow-md shadow-[#FF5F38]/25">
              <Briefcase className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]" />
                <span className="text-[#FF5F38] text-xs font-black uppercase tracking-wider">
                  Industry Exposure &amp; Academic Assessment
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
                Internship Portal
              </h1>
              <p className="text-sm sm:text-base text-[#0B2E26]/80 font-medium mt-1.5 max-w-2xl leading-relaxed">
                Select your semester below to register company details, upload your offer letter, complete 2 mandatory reviews, and submit your final internship report.
              </p>
            </div>
          </div>

          <div className="relative z-10 shrink-0 self-start lg:self-auto">
            <div className="px-5 py-3 rounded-2xl bg-white/90 border border-[#EADBD0] text-xs sm:text-sm font-extrabold text-[#111827] shadow-2xs flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FF5F38]" />
              <span>2 Reviews • 250 Marks</span>
            </div>
          </div>
        </div>

        {/* 7th & 8th Semester Cards (Compact Card Design matching Projects Section) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SEMESTER_CARDS.map((card) => (
            <div
              key={card.key}
              onClick={() => setSelectedSem(card.key)}
              className="bg-white border border-[#EADBD0] hover:border-[#FF5F38] shadow-sm hover:shadow-xl rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 cursor-pointer group"
            >
              <div className={`absolute top-6 left-6 px-3 py-1 ${card.badgeStyle} font-black text-sm rounded-lg`}>
                {card.badgeNum}
              </div>

              <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#FAF2EC] text-[#FF5F38] border border-[#EADBD0]">
                <span>250 Marks</span>
              </div>

              <div className="flex justify-center mt-10 mb-6 relative">
                <div className={`absolute inset-0 ${card.glowBg} blur-2xl rounded-full transform scale-125`} />
                <span className="text-[76px] filter drop-shadow-lg relative z-10 duration-300 group-hover:scale-110 select-none transition-transform">
                  {card.emoji}
                </span>
              </div>

              <div className="flex-1 space-y-2 text-left">
                <h3 className="text-xl font-black text-[#111827] group-hover:text-[#FF5F38] transition-colors">
                  {card.title}
                </h3>
                <p className="text-sm font-bold text-slate-600">{card.subtitle}</p>
                <p className="text-xs text-slate-500 leading-relaxed min-h-[44px]">
                  {card.description}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSem(card.key);
                }}
                className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors cursor-pointer"
              >
                <span>Click to view internship</span>
                <div className="w-8 h-8 rounded-full bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* VIEW 2: SELECTED SEMESTER INTERNSHIP MODULE (OFFER -> 2 REVIEWS -> REPORT)*/
  /* ========================================================================= */
  const bothReviewsDone = currentData.review1Completed && currentData.review2Completed;

  return (
    <div className="space-y-7 animate-fadeIn max-w-[1600px] mx-auto pb-24 font-serif">
      {/* Top Bar: Back Button + Semester Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSelectedSem(null)}
          className="px-4 py-2.5 bg-white hover:bg-[#FF5F38] text-[#111827] hover:text-white text-xs sm:text-sm font-bold rounded-2xl border border-[#EADBD0] hover:border-[#FF5F38] transition flex items-center gap-2 cursor-pointer shadow-2xs group"
        >
          <ArrowLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
          <span>Back to Internship Semesters</span>
        </button>

        <span className="px-4 py-2 rounded-full bg-white border border-[#EADBD0] text-xs font-extrabold text-[#0B2E26] shadow-2xs">
          {selectedSem} Semester Track
        </span>
      </div>

      {/* Semester Header Banner */}
      <div className="bg-gradient-to-r from-[#FADCC7] via-[#FFF3EB] to-[#FFECD9] p-7 sm:p-9 rounded-[28px] text-[#0B2E26] shadow-sm relative overflow-hidden border border-[#FF5F38]/20">
        <div className="absolute top-6 right-12 w-3 h-3 rounded-full bg-[#FF5F38]" />
        <div className="absolute -bottom-3 left-16 w-8 h-8 rounded-full bg-[#FF5F38]/25" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-white/85 text-[#FF5F38] px-3.5 py-1 rounded-full mb-2.5 border border-[#FF5F38]/15">
              {selectedSem} Semester Internship
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">
              {selectedSem} Semester Industry Internship &amp; Evaluation
            </h1>
            <p className="text-sm sm:text-base font-medium text-[#0B2E26]/80 max-w-3xl mt-1.5 leading-relaxed">
              Submit your company &amp; offer letter details, complete Review 1 &amp; Review 2 with your documents, and upload your final internship project report.
            </p>
          </div>
          <div className="bg-white/90 px-5 py-3.5 rounded-2xl border border-[#EADBD0] shrink-0 shadow-2xs self-start md:self-auto">
            <p className="text-[11px] font-bold text-[#FF5F38] uppercase tracking-wider">Evaluation Pattern</p>
            <p className="text-lg font-black text-[#111827]">2 Reviews • 250 Marks</p>
          </div>
        </div>
      </div>

      {/* 4-Step Progress Tracker */}
      <div className="bg-white border border-[#EADBD0] shadow-sm p-6 sm:p-8 rounded-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#111827] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF5F38]" />
              <span>{selectedSem} Semester Progress Tracker</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Completion status across Offer Letter, Review 1, Review 2, and Final Report
            </p>
          </div>
          <span className="px-4 py-1.5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-xl sm:text-2xl font-black text-[#FF5F38] self-start sm:self-auto">
            {currentProgress.percent}%
          </span>
        </div>

        <div className="w-full bg-[#FAF2EC] h-3 rounded-full overflow-hidden border border-[#EADBD0] mb-5">
          <div
            className="bg-gradient-to-r from-[#FF5F38] to-amber-500 h-full transition-all duration-500 rounded-full"
            style={{ width: `${currentProgress.percent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-left text-xs">
          {currentProgress.steps.map((s) => (
            <div
              key={s.id}
              className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-1.5 ${
                s.isDone
                  ? "bg-emerald-50/60 border-emerald-200 text-[#111827]"
                  : "bg-[#FAF2EC]/60 border-[#EADBD0] text-slate-500"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                  Step 0{s.id}
                </span>
                {s.isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                )}
              </div>
              <div className="text-xs sm:text-sm font-black text-[#111827] truncate">{s.title}</div>
              <div className={`text-[11px] font-bold ${s.isDone ? "text-emerald-700" : "text-slate-400"}`}>
                {s.isDone ? "Completed" : "Pending"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 1: STUDENT DETAILS, COMPANY NAME & OFFER LETTER UPLOAD */}
      <form
        onSubmit={handleSaveRegistration}
        className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADBD0] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] border border-[#FADCC7] text-[#FF5F38] flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                Step 1 • Onboarding &amp; Offer Verification
              </span>
              <h2 className="text-lg sm:text-xl font-black text-[#111827]">
                Student Info, Internship Company &amp; Offer Letter
              </h2>
            </div>
          </div>

          {currentData.offerLetter && currentData.companyName.trim() ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
              <CheckCircle2 className="w-4 h-4" /> Offer Registered
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 self-start sm:self-auto">
              <Clock className="w-4 h-4" /> Pending Upload
            </span>
          )}
        </div>

        {/* Subsection A: Student Details */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF2EC]/55 border border-[#EADBD0] space-y-4">
          <div className="text-xs font-black uppercase tracking-wider text-[#0B2E26]">
            Student Details
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Student Name *
              </label>
              <input
                type="text"
                required
                placeholder="Enter your full name"
                value={currentData.studentName}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, studentName: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Registration / USN Number
              </label>
              <input
                type="text"
                placeholder="e.g. 24BTCE186"
                value={currentData.registerNo}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, registerNo: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Student Mobile Number
              </label>
              <input
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={currentData.mobileNumber || ""}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, mobileNumber: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>
          </div>
        </div>

        {/* Subsection B: Company & Internship Details */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF2EC]/55 border border-[#EADBD0] space-y-4">
          <div className="text-xs font-black uppercase tracking-wider text-[#0B2E26]">
            Company &amp; Duration Details
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Internship Company Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Infosys, Bosch, Microsoft..."
                value={currentData.companyName}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, companyName: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Role / Domain
              </label>
              <input
                type="text"
                placeholder="e.g. Software Engineer Intern"
                value={currentData.roleTitle}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, roleTitle: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Internship Mode
              </label>
              <select
                value={currentData.workMode}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({
                    ...prev,
                    workMode: e.target.value as "Onsite" | "Hybrid" | "Remote",
                  }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition cursor-pointer"
              >
                <option value="Onsite">Onsite</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Industry Mentor / Supervisor
              </label>
              <input
                type="text"
                placeholder="Supervisor name (optional)"
                value={currentData.industryMentor}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, industryMentor: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={currentData.startDate}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                End Date
              </label>
              <input
                type="date"
                value={currentData.endDate}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EADBD0] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/15 transition"
              />
            </div>
          </div>
        </div>

        {/* Offer Letter Upload Zone */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-[#111827]">
              Upload Official Offer Letter *
            </label>
            <span className="text-[11px] font-medium text-slate-400">
              PDF, DOC, DOCX, PNG, JPG
            </span>
          </div>

          {currentData.offerLetter ? (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#111827] truncate">
                    {currentData.offerLetter.name}
                  </div>
                  <div className="text-xs text-emerald-700 font-medium">
                    {currentData.offerLetter.size} • Uploaded {currentData.offerLetter.uploadedAt}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenUploadedFile(currentData.offerLetter)}
                  className="px-3.5 py-2 bg-[#0B2E26] hover:bg-[#FF5F38] text-white text-xs font-bold rounded-xl cursor-pointer transition"
                >
                  Open File
                </button>
                <label className="px-3.5 py-2 bg-white hover:bg-[#FAF2EC] text-[#111827] text-xs font-bold rounded-xl border border-[#EADBD0] cursor-pointer transition">
                  Replace File
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    onChange={handleOfferLetterUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => updateCurrentSem((prev) => ({ ...prev, offerLetter: null }))}
                  className="p-2 bg-white hover:bg-rose-50 text-rose-600 rounded-xl border border-[#EADBD0] cursor-pointer transition"
                  title="Remove Offer Letter"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <label className="flex flex-col sm:flex-row items-center justify-center gap-4 p-6 rounded-2xl border-2 border-dashed border-[#FF5F38]/40 bg-[#FAF2EC]/60 hover:bg-[#FFF8F4] hover:border-[#FF5F38] transition cursor-pointer">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#EADBD0] text-[#FF5F38] flex items-center justify-center shadow-2xs">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-sm font-extrabold text-[#FF5F38]">
                  Click to upload your Internship Offer Letter
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official company offer / joining letter with role and duration
                </p>
              </div>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                onChange={handleOfferLetterUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-3 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs sm:text-sm font-extrabold rounded-2xl shadow-md shadow-[#FF5F38]/20 transition cursor-pointer"
          >
            Save {selectedSem} Sem Offer &amp; Company Details
          </button>
        </div>
      </form>

      {/* SECTION 2: TWO MANDATORY SEMESTER REVIEWS (SIMILAR TO PROJECTS) */}
      <div className="space-y-4">
        <div className="bg-white border border-[#EADBD0] rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF5F38]">
              Step 2 &amp; Step 3 • Continuous Assessment
            </span>
            <h2 className="text-xl font-black text-[#111827]">
              {selectedSem} Semester Reviews (2 Reviews — Same Structure as Projects)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Similar to Capstone Projects, every internship semester consists of <strong>Review 1 (125 Marks)</strong> and <strong>Review 2 (125 Marks)</strong> prior to the Final Phase report submission.
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-[#FAF2EC] border border-[#EADBD0] text-sm font-bold text-[#111827] shrink-0 self-start sm:self-auto">
            {(currentData.review1Completed ? 1 : 0) + (currentData.review2Completed ? 1 : 0)} / 2 Reviews Done
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {REVIEW_PHASES.map((phase) => {
            const isR1 = phase.key === "review1";
            const isCompleted = isR1 ? currentData.review1Completed : currentData.review2Completed;
            const completedAt = isR1 ? currentData.review1CompletedAt : currentData.review2CompletedAt;
            const awardedTotal = isR1 ? currentData.review1Total : currentData.review2Total;
            const reviewerRemarks = isR1 ? currentData.review1MentorRemarks : currentData.review2MentorRemarks;
            const evaluatedBy = isR1 ? currentData.review1EvaluatedBy : currentData.review2EvaluatedBy;
            const uploadedCount = phase.documents.filter((doc) => Boolean(currentData[doc.fieldKey])).length;

            return (
              <div
                key={phase.key}
                className="bg-white rounded-3xl border border-[#EADBD0] shadow-sm overflow-hidden hover:shadow-lg hover:border-[#FF5F38] transition-all duration-300 flex flex-col"
              >
                {/* Header */}
                <div className="px-6 py-4 border-b border-[#FADCC7] bg-[#FFF8F4] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-black text-[#111827] truncate">{phase.title}</h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{phase.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-3 py-1 bg-[#FFDAC5] text-[#D94625] font-bold text-xs rounded-full whitespace-nowrap">
                      {awardedTotal !== null && awardedTotal !== undefined ? `${awardedTotal} / 125 M` : phase.badge}
                    </span>
                    {isCompleted && (
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold text-[11px] rounded-full whitespace-nowrap">
                        ✓ Done
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    {/* Rubric Components */}
                    <div className="space-y-2.5">
                      {phase.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FAF2EC]/50 border border-[#EADBD0] shadow-2xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#FF5F38] border border-[#EADBD0] shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-[#111827] truncate">{item.title}</span>
                            </div>
                            <span className="px-2.5 py-1 bg-white border border-[#FADCC7] rounded-lg font-bold text-[#D94625] shrink-0 text-xs whitespace-nowrap">
                              {item.marks} M
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Reviewer Feedback */}
                    {reviewerRemarks && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/75 border border-emerald-200 text-xs text-emerald-900">
                        <div className="font-extrabold mb-0.5">
                          Reviewer Feedback{evaluatedBy ? ` (${evaluatedBy})` : ""}:
                        </div>
                        <div className="leading-relaxed">{reviewerRemarks}</div>
                      </div>
                    )}

                    {/* Submit Documents Section */}
                    <div className="pt-1 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                          Submit Documents
                        </span>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF2EC] text-slate-600 border border-[#EADBD0]">
                          {uploadedCount} / {phase.documents.length} Uploaded
                        </span>
                      </div>

                      <div className="space-y-2">
                        {phase.documents.map((doc) => {
                          const uploaded = currentData[doc.fieldKey] || null;
                          return (
                            <div
                              key={doc.fieldKey}
                              className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                                uploaded
                                  ? "bg-emerald-50/70 border-emerald-200"
                                  : "bg-[#FAF2EC]/55 border-[#EADBD0]"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-extrabold text-[#111827] flex items-center gap-1.5">
                                  <FileText className={`w-3.5 h-3.5 shrink-0 ${uploaded ? "text-emerald-700" : "text-[#FF5F38]"}`} />
                                  <span className="truncate">{doc.label}</span>
                                </div>
                                {uploaded ? (
                                  <div className="text-[11px] text-emerald-700 font-medium truncate mt-0.5" title={uploaded.name}>
                                    {uploaded.name} • {uploaded.size}
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                    Accepted: {doc.hint}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {uploaded ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenUploadedFile(uploaded)}
                                      className="px-2.5 py-1.5 bg-[#0B2E26] hover:bg-[#FF5F38] text-white text-[11px] font-bold rounded-lg cursor-pointer transition"
                                    >
                                      Open
                                    </button>
                                    <label className="px-2.5 py-1.5 bg-white hover:bg-[#FAF2EC] text-[#111827] text-[11px] font-bold rounded-lg border border-[#EADBD0] cursor-pointer transition">
                                      Replace
                                      <input
                                        type="file"
                                        accept={doc.accept}
                                        onChange={(e) => handleReviewDocUpload(doc.fieldKey, doc.label, e)}
                                        className="hidden"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateCurrentSem((prev) => ({
                                          ...prev,
                                          [doc.fieldKey]: null,
                                        }))
                                      }
                                      className="p-1.5 bg-white hover:bg-rose-50 text-rose-600 rounded-lg border border-[#EADBD0] cursor-pointer transition"
                                      title={`Remove ${doc.label}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-[11px] font-bold rounded-lg shadow-2xs cursor-pointer transition whitespace-nowrap">
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Upload</span>
                                    <input
                                      type="file"
                                      accept={doc.accept}
                                      onChange={(e) => handleReviewDocUpload(doc.fieldKey, doc.label, e)}
                                      className="hidden"
                                    />
                                  </label>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">
                      {isCompleted ? `Completed on ${completedAt}` : "Evaluation status: Pending"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCompleteReview(phase.key)}
                      disabled={isCompleted}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        isCompleted
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                          : "bg-[#0B2E26] hover:bg-[#FF5F38] text-white shadow-xs"
                      }`}
                    >
                      {isCompleted ? "✓ Review Completed" : `Complete ${phase.title}`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 3: FINAL PHASE AFTER 2 REVIEWS — SUBMIT INTERNSHIP PROJECT REPORT */}
      <div className="p-6 sm:p-8 rounded-[24px] border border-[#EADBD0] bg-white shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-[#FF5F38]" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EADBD0] pb-4 pl-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFF8F4] border border-[#FADCC7] text-[#FF5F38] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF5F38]">
                Step 4 • Final Phase (After 2 Reviews)
              </span>
              <h2 className="text-xl font-black text-[#111827]">
                Submit {selectedSem} Semester Internship Project Report
              </h2>
            </div>
          </div>

          {currentData.finalReportVerified ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 self-start sm:self-auto">
              <CheckCircle2 className="w-4 h-4" /> Verified by Mentor
            </span>
          ) : currentData.finalReportSubmitted ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
              <CheckCircle2 className="w-4 h-4" /> Report Submitted ({currentData.finalReportSubmittedAt})
            </span>
          ) : bothReviewsDone ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 self-start sm:self-auto">
              <Sparkles className="w-4 h-4" /> Unlocked • Ready for Final Submission
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 self-start sm:self-auto">
              <Lock className="w-3.5 h-3.5" /> Unlocks After Review 1 &amp; Review 2
            </span>
          )}
        </div>

        {!bothReviewsDone && (
          <div className="ml-2 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Complete both <strong>Review 1 (CIA)</strong> and <strong>Review 2 (ESE)</strong> above to unlock and submit your final {selectedSem} Semester Internship Project Report.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmitFinalReport} className="space-y-5 pl-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Internship Project Report Title *
              </label>
              <input
                type="text"
                disabled={!bothReviewsDone}
                placeholder="e.g. Scalable Microservices Platform at Infosys"
                value={currentData.reportTitle}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, reportTitle: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] text-sm font-semibold text-[#111827] disabled:opacity-60 focus:outline-none focus:border-[#FF5F38]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1.5">
                Key Deliverables / Outcomes Summary
              </label>
              <input
                type="text"
                disabled={!bothReviewsDone}
                placeholder="Technologies used, modules built, and outcomes..."
                value={currentData.reportSummary}
                onChange={(e) =>
                  updateCurrentSem((prev) => ({ ...prev, reportSummary: e.target.value }))
                }
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] text-sm font-semibold text-[#111827] disabled:opacity-60 focus:outline-none focus:border-[#FF5F38]"
              />
            </div>
          </div>

          {/* Report File Upload */}
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-2">
              Upload Final Internship Project Report (PDF / DOCX) *
            </label>
            {currentData.finalReportFile ? (
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#111827] truncate">
                      {currentData.finalReportFile.name}
                    </div>
                    <div className="text-xs text-emerald-700 font-medium">
                      {currentData.finalReportFile.size} • Uploaded {currentData.finalReportFile.uploadedAt}
                    </div>
                  </div>
                </div>
                {bothReviewsDone && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenUploadedFile(currentData.finalReportFile)}
                      className="px-3.5 py-2 bg-[#0B2E26] hover:bg-[#FF5F38] text-white text-xs font-bold rounded-xl cursor-pointer transition"
                    >
                      Open Report
                    </button>
                    <label className="px-3.5 py-2 bg-white hover:bg-[#FAF2EC] text-[#111827] text-xs font-bold rounded-xl border border-[#EADBD0] cursor-pointer transition">
                      Replace Report
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFinalReportFileUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrentSem((prev) => ({
                          ...prev,
                          finalReportFile: null,
                          finalReportSubmitted: false,
                        }))
                      }
                      className="p-2 bg-white hover:bg-rose-50 text-rose-600 rounded-xl border border-[#EADBD0] cursor-pointer transition"
                      title="Remove Report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <label
                className={`flex flex-col sm:flex-row items-center justify-center gap-4 p-6 rounded-2xl border-2 border-dashed transition ${
                  bothReviewsDone
                    ? "border-[#FF5F38]/40 bg-[#FAF2EC]/60 hover:bg-[#FFF8F4] hover:border-[#FF5F38] cursor-pointer"
                    : "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-white border border-[#EADBD0] text-[#FF5F38] flex items-center justify-center shadow-2xs">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-sm font-extrabold text-[#FF5F38]">
                    Click to upload Final Internship Project Report
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload your formatted internship project report (PDF or DOCX) after both reviews are complete
                  </p>
                </div>
                <input
                  type="file"
                  disabled={!bothReviewsDone}
                  accept=".pdf,.doc,.docx"
                  onChange={handleFinalReportFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <Calendar className="w-4 h-4 text-[#FF5F38]" />
              <span>Academic Record • {selectedSem} Semester Internship</span>
            </div>
            <button
              type="submit"
              disabled={!bothReviewsDone}
              className="px-6 py-3 bg-[#FF5F38] hover:bg-[#E54D26] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold rounded-2xl shadow-md shadow-[#FF5F38]/20 transition cursor-pointer"
            >
              {currentData.finalReportSubmitted
                ? "Update Submitted Internship Report"
                : "Submit Final Internship Project Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

