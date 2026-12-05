export type InternshipSemKey = "7th" | "8th";

export interface UploadedFileMeta {
  name: string;
  size: string;
  uploadedAt: string;
  mimeType?: string;
  dataUrl?: string;
}

export function dataUrlToBlobUrl(dataUrl?: string | null): string | null {
  if (!dataUrl || typeof window === "undefined") return null;
  try {
    const [header, base64] = dataUrl.split(",");
    if (!base64) return null;
    const mimeMatch = header.match(/data:([^;]+);base64/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export interface Review1Scores {
  scope: number;
  onboarding: number;
  presentation: number;
}

export interface Review2Scores {
  implementation: number;
  industryFeedback: number;
  viva: number;
}

export interface SemesterInternshipData {
  studentName: string;
  registerNo: string;
  mobileNumber?: string;
  companyName: string;
  roleTitle: string;
  workMode: "Onsite" | "Hybrid" | "Remote";
  startDate: string;
  endDate: string;
  industryMentor: string;
  offerLetter: UploadedFileMeta | null;
  detailsSaved: boolean;
  review1Notes: string;
  review1Completed: boolean;
  review1CompletedAt: string | null;
  review1Scores: Review1Scores;
  review1Total: number | null;
  review1MentorRemarks: string;
  review1EvaluatedBy: string | null;
  review1EvaluatedAt: string | null;
  review1InterimReportFile?: UploadedFileMeta | null;
  review1PptFile?: UploadedFileMeta | null;
  review2Notes: string;
  review2Completed: boolean;
  review2CompletedAt: string | null;
  review2Scores: Review2Scores;
  review2Total: number | null;
  review2MentorRemarks: string;
  review2EvaluatedBy: string | null;
  review2EvaluatedAt: string | null;
  review2EvalSheetFile?: UploadedFileMeta | null;
  review2ReportFile?: UploadedFileMeta | null;
  review2PptFile?: UploadedFileMeta | null;
  reportTitle: string;
  reportSummary: string;
  finalReportFile: UploadedFileMeta | null;
  finalReportSubmitted: boolean;
  finalReportSubmittedAt: string | null;
  finalReportVerified: boolean;
  finalReportMentorRemarks: string;
}

export type InternshipsStore = Record<InternshipSemKey, SemesterInternshipData>;

export const INTERNSHIP_STORAGE_KEY_PREFIX = "nexus_student_internships_v1";

export const INTERNSHIP_REVIEW1_CRITERIA: {
  key: keyof Review1Scores;
  title: string;
  maxMarks: number;
}[] = [
  { key: "scope", title: "Offer Letter & Problem Scope Verification", maxMarks: 15 },
  { key: "onboarding", title: "Company Onboarding & System Study", maxMarks: 15 },
  { key: "presentation", title: "Weekly Log & Review 1 Presentation", maxMarks: 20 },
];

export const INTERNSHIP_REVIEW2_CRITERIA: {
  key: keyof Review2Scores;
  title: string;
  maxMarks: number;
}[] = [
  { key: "implementation", title: "Technical Implementation & Deliverables", maxMarks: 20 },
  { key: "industryFeedback", title: "Industry Mentor Feedback & Performance", maxMarks: 15 },
  { key: "viva", title: "Final Viva Presentation & Demo", maxMarks: 15 },
];

export function createEmptySemesterInternship(
  studentName = "",
  registerNo = "",
  mobileNumber = ""
): SemesterInternshipData {
  return {
    studentName,
    registerNo,
    mobileNumber,
    companyName: "",
    roleTitle: "",
    workMode: "Onsite",
    startDate: "",
    endDate: "",
    industryMentor: "",
    offerLetter: null,
    detailsSaved: false,
    review1Notes: "",
    review1Completed: false,
    review1CompletedAt: null,
    review1Scores: { scope: 0, onboarding: 0, presentation: 0 },
    review1Total: null,
    review1MentorRemarks: "",
    review1EvaluatedBy: null,
    review1EvaluatedAt: null,
    review1InterimReportFile: null,
    review1PptFile: null,
    review2Notes: "",
    review2Completed: false,
    review2CompletedAt: null,
    review2Scores: { implementation: 0, industryFeedback: 0, viva: 0 },
    review2Total: null,
    review2MentorRemarks: "",
    review2EvaluatedBy: null,
    review2EvaluatedAt: null,
    review2EvalSheetFile: null,
    review2ReportFile: null,
    review2PptFile: null,
    reportTitle: "",
    reportSummary: "",
    finalReportFile: null,
    finalReportSubmitted: false,
    finalReportSubmittedAt: null,
    finalReportVerified: false,
    finalReportMentorRemarks: "",
  };
}

export function getInternshipStorageKey(email?: string | null): string {
  return `${INTERNSHIP_STORAGE_KEY_PREFIX}_${(email || "default").trim().toLowerCase()}`;
}

export function loadStudentInternshipStore(
  email?: string | null,
  fallbackName = "",
  fallbackRegNo = "",
  fallbackPhone = ""
): InternshipsStore {
  const empty: InternshipsStore = {
    "7th": createEmptySemesterInternship(fallbackName, fallbackRegNo, fallbackPhone),
    "8th": createEmptySemesterInternship(fallbackName, fallbackRegNo, fallbackPhone),
  };

  if (typeof window === "undefined") return empty;

  try {
    const normalizedKey = getInternshipStorageKey(email);
    const legacyKey = `${INTERNSHIP_STORAGE_KEY_PREFIX}_${email || "default"}`;
    const raw = localStorage.getItem(normalizedKey) || localStorage.getItem(legacyKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      "7th": { ...createEmptySemesterInternship(fallbackName, fallbackRegNo, fallbackPhone), ...(parsed["7th"] || {}) },
      "8th": { ...createEmptySemesterInternship(fallbackName, fallbackRegNo, fallbackPhone), ...(parsed["8th"] || {}) },
    };
  } catch {
    return empty;
  }
}

export function saveStudentInternshipStore(
  email: string | null | undefined,
  store: InternshipsStore
): void {
  if (typeof window === "undefined") return;
  const normalizedKey = getInternshipStorageKey(email);
  try {
    const serialized = JSON.stringify(store);
    if (localStorage.getItem(normalizedKey) !== serialized) {
      localStorage.setItem(normalizedKey, serialized);
      window.dispatchEvent(new CustomEvent("nexus-internship-updated", { detail: { email } }));
    }
  } catch (err) {
    // Fallback if file dataUrl exceeded localStorage quota: save metadata without large dataUrl payloads
    try {
      const stripDataUrl = (f?: UploadedFileMeta | null) =>
        f ? { name: f.name, size: f.size, uploadedAt: f.uploadedAt, mimeType: f.mimeType } : null;
      const compactSem = (s: SemesterInternshipData): SemesterInternshipData => ({
        ...s,
        offerLetter: stripDataUrl(s.offerLetter),
        review1InterimReportFile: stripDataUrl(s.review1InterimReportFile),
        review1PptFile: stripDataUrl(s.review1PptFile),
        review2EvalSheetFile: stripDataUrl(s.review2EvalSheetFile),
        review2ReportFile: stripDataUrl(s.review2ReportFile),
        review2PptFile: stripDataUrl(s.review2PptFile),
        finalReportFile: stripDataUrl(s.finalReportFile),
      });
      const compact: InternshipsStore = {
        "7th": compactSem(store["7th"]),
        "8th": compactSem(store["8th"]),
      };
      localStorage.setItem(normalizedKey, JSON.stringify(compact));
      window.dispatchEvent(new CustomEvent("nexus-internship-updated", { detail: { email } }));
    } catch {
      console.error("Failed to save student internship store:", err);
    }
  }
}

export interface SubmittedInternshipDocItem {
  key: string;
  label: string;
  reviewStage: string;
  file: UploadedFileMeta;
}

export function getSubmittedInternshipDocuments(
  semData?: Partial<SemesterInternshipData> | null
): SubmittedInternshipDocItem[] {
  if (!semData) return [];
  const slots: { key: string; label: string; reviewStage: string; file?: UploadedFileMeta | null }[] = [
    { key: "offerLetter", label: "Offer Letter", reviewStage: "Onboarding", file: semData.offerLetter },
    { key: "review1InterimReportFile", label: "Interim Report", reviewStage: "Review 1 (CIA)", file: semData.review1InterimReportFile },
    { key: "review1PptFile", label: "PPT", reviewStage: "Review 1 (CIA)", file: semData.review1PptFile },
    { key: "review2EvalSheetFile", label: "Company Evaluation Sheet", reviewStage: "Review 2 (ESE)", file: semData.review2EvalSheetFile },
    { key: "review2ReportFile", label: "Report", reviewStage: "Review 2 (ESE)", file: semData.review2ReportFile },
    { key: "review2PptFile", label: "PPT", reviewStage: "Review 2 (ESE)", file: semData.review2PptFile },
    { key: "finalReportFile", label: "Final Internship Project Report", reviewStage: "Final Phase", file: semData.finalReportFile },
  ];
  return slots.filter((s): s is SubmittedInternshipDocItem => Boolean(s.file));
}

export function hasAnyInternshipUploads(store?: Partial<InternshipsStore> | null): boolean {
  if (!store) return false;
  return (["7th", "8th"] as InternshipSemKey[]).some((sk) => {
    const d = store[sk];
    if (!d) return false;
    return Boolean(
      d.detailsSaved ||
        (d.companyName && d.companyName.trim()) ||
        d.finalReportSubmitted ||
        d.review1Completed ||
        d.review2Completed ||
        getSubmittedInternshipDocuments(d).length > 0
    );
  });
}
