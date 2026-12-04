import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useNotification } from '@/context/NotificationContext';
import {
  Target,
  CheckCircle,
  CheckCircle2,
  BarChart,
  FileText,
  MonitorPlay,
  Presentation,
  Award,
  BookOpen,
  Mic,
  MapPin,
  Upload,
  Download,
  Trash2,
  Send,
} from 'lucide-react';

const evaluationData = {
  summary: {
    ca: 125,
    ese: 125,
    total: 250
  },
  reviews: [
    {
      id: 1,
      title: "Review 1 (CIA)",
      phaseTag: "CA • Continuous Internal Assessment",
      totalMarks: 125,
      totalWeightage: 70,
      items: [
        {
          id: '1-1',
          title: "Project Planning and Proposal",
          mode: "Offline",
          marks: 30,
          weightage: 20,
          icon: Target
        },
        {
          id: '1-2',
          title: "Literature Survey",
          mode: "Offline",
          marks: 20,
          weightage: 10,
          icon: BookOpen
        },
        {
          id: '1-3',
          title: "Implementation and Progress Monitoring",
          mode: "Offline",
          marks: 50,
          weightage: 20,
          icon: BarChart
        },
        {
          id: '1-4',
          title: "Presentation & Report",
          mode: "Offline",
          marks: 25,
          weightage: 20,
          icon: Presentation
        }
      ]
    },
    {
      id: 2,
      title: "Review 2 (ESE)",
      phaseTag: "ESE • End Semester Examination",
      totalMarks: 125,
      totalWeightage: 30,
      items: [
        {
          id: '2-1',
          title: "Viva voce",
          mode: "Offline",
          marks: 62.5,
          weightage: 15,
          icon: Mic
        },
        {
          id: '2-2',
          title: "Final Project Presentation",
          mode: "Offline",
          marks: 62.5,
          weightage: 15,
          icon: MonitorPlay
        }
      ]
    }
  ]
};

const REVIEW_SUBMISSION_SECTIONS = [
  {
    reviewKey: "review1",
    badge: "Review 1",
    title: "Review 1 (CIA) Documents",
    subtitle: "Upload Review 1 PPT and Report separately.",
    submitLabel: "Submit Review 1 Documents",
    slots: [
      {
        key: "ppt",
        title: "Presentation (PPT)",
        desc: "Review 1 slides (.ppt, .pptx, .pdf)",
        accept:
          ".ppt,.pptx,.pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf",
        icon: Presentation,
      },
      {
        key: "report",
        title: "Review 1 Report",
        desc: "Review 1 project report (.pdf, .doc, .docx)",
        accept:
          ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        icon: FileText,
      },
    ],
  },
  {
    reviewKey: "review2",
    badge: "Review 2",
    title: "Review 2 (ESE) Documents",
    subtitle: "Upload Implementation Paper, PPT, and Report separately.",
    submitLabel: "Submit Review 2 Documents",
    slots: [
      {
        key: "implementationPaper",
        title: "Implementation Paper",
        desc: "Project implementation paper (.pdf, .doc, .docx)",
        accept:
          ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        icon: BookOpen,
      },
      {
        key: "ppt",
        title: "Presentation (PPT)",
        desc: "Final Review 2 slides (.ppt, .pptx, .pdf)",
        accept:
          ".ppt,.pptx,.pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf",
        icon: Presentation,
      },
      {
        key: "report",
        title: "Project Report",
        desc: "Final project report (.pdf, .doc, .docx)",
        accept:
          ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        icon: FileText,
      },
    ],
  },
];

function createEmptySubmissions() {
  return {
    review1: { files: {}, submittedAt: null },
    review2: { files: {}, submittedAt: null },
  };
}

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function persistSubmissions(storageKey, nextState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState));
  } catch {
    // Fallback without base64 payloads if localStorage quota is tight
    try {
      const stripped = Object.fromEntries(
        Object.entries(nextState).map(([reviewKey, rev]) => [
          reviewKey,
          {
            ...rev,
            files: Object.fromEntries(
              Object.entries(rev.files || {}).map(([slotKey, f]) => [
                slotKey,
                f ? { ...f, dataUrl: undefined } : undefined,
              ])
            ),
          },
        ])
      );
      localStorage.setItem(storageKey, JSON.stringify(stripped));
    } catch {
      // Ignore storage failures safely
    }
  }
}

/**
 * Interactive Review 1 / Review 2 document upload and submission card.
 */
function ReviewSubmissionCard({
  section,
  sectionState,
  onFileUpload,
  onRemoveFile,
  onDownloadFile,
  onSubmitSection,
}) {
  const uploadedFiles = sectionState?.files || {};
  const uploadedCount = section.slots.filter((slot) => Boolean(uploadedFiles[slot.key])).length;
  const allUploaded = uploadedCount === section.slots.length;
  const isSubmitted = Boolean(sectionState?.submittedAt);

  return (
    <div className="bg-white rounded-[22px] border border-[#EADBD0] shadow-sm overflow-hidden hover:shadow-md hover:border-[#FF5F38] transition-all duration-300 flex flex-col">
      <div className="px-5 py-4 border-b border-[#FADCC7] bg-[#FFF8F4] flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#FFDAC5] text-[#D94625]">
              {section.badge}
            </span>
            {isSubmitted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Submitted
              </span>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#111827] mt-1">{section.title}</h3>
          <p className="text-[11px] font-medium text-slate-500 mt-0.5">{section.subtitle}</p>
        </div>

        <span className="px-2.5 py-1 bg-white border border-[#EADBD0] text-[#111827] font-bold text-[11px] rounded-full shrink-0 whitespace-nowrap">
          {uploadedCount} / {section.slots.length} Uploaded
        </span>
      </div>

      <div className="p-4">
        <div
          className={`grid grid-cols-1 gap-3.5 ${
            section.slots.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
          }`}
        >
          {section.slots.map((slot) => {
            const Icon = slot.icon;
            const file = uploadedFiles[slot.key];
            return (
              <div
                key={slot.key}
                className="h-full p-3.5 rounded-xl border border-[#EADBD0] bg-[#FAF2EC]/40 hover:bg-[#FFF8F4] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#FADCC7] flex items-center justify-center text-[#FF5F38] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-[13px] text-[#111827] leading-tight">{slot.title}</h4>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">{slot.desc}</p>
                  </div>
                </div>

                {file ? (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-emerald-200">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="text-[11px] font-bold text-[#111827] truncate">{file.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <label className="px-2 py-1 rounded-md bg-[#FAF2EC] hover:bg-[#FF5F38] text-slate-700 hover:text-white text-[10px] font-bold transition cursor-pointer">
                        Replace
                        <input
                          type="file"
                          accept={slot.accept}
                          onChange={(e) => onFileUpload(section.reviewKey, slot.key, slot.title, e)}
                          className="hidden"
                        />
                      </label>
                      {file.dataUrl && (
                        <button
                          type="button"
                          onClick={() => onDownloadFile(file)}
                          className="p-1 rounded-md bg-[#FAF2EC] hover:bg-[#FF5F38] text-slate-700 hover:text-white transition cursor-pointer"
                          title={`Download ${file.name}`}
                        >
                          <Download className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveFile(section.reviewKey, slot.key)}
                        className="p-1 rounded-md text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                        title={`Remove ${slot.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#EADBD0]/60 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-400">No file selected</span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] text-[#111827] hover:text-white border border-[#EADBD0] hover:border-[#FF5F38] text-[11px] font-bold transition cursor-pointer shrink-0 shadow-2xs whitespace-nowrap">
                      <Upload className="w-3 h-3" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept={slot.accept}
                        onChange={(e) => onFileUpload(section.reviewKey, slot.key, slot.title, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-5 py-3.5 bg-[#FAF2EC]/60 border-t border-[#EADBD0] flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] font-semibold text-slate-600">
          {isSubmitted
            ? `Submitted on ${sectionState.submittedAt}`
            : allUploaded
              ? "Ready to submit all uploaded documents."
              : `Upload all ${section.slots.length} documents to submit.`}
        </div>
        <button
          type="button"
          onClick={() => onSubmitSection(section)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs transition cursor-pointer shadow-sm whitespace-nowrap ${
            isSubmitted
              ? "bg-[#0B2E26] hover:bg-[#071f1a] text-white"
              : "bg-[#FF5F38] hover:bg-[#E54D26] text-white"
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitted ? "Update Submission" : section.submitLabel}</span>
        </button>
      </div>
    </div>
  );
}

export default function EighthSemesterReview({ userTeam = null }) {
  const { uploadTeamProjectDocument } = useApp();
  const { showToast } = useNotification();

  const storageKey = `capstone_phase3_submissions_${userTeam?.id || "default"}`;
  const [submissions, setSubmissions] = useState(createEmptySubmissions);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSubmissions({
          review1: parsed.review1 || { files: {}, submittedAt: null },
          review2: parsed.review2 || { files: {}, submittedAt: null },
        });
      } else {
        setSubmissions(createEmptySubmissions());
      }
    } catch {
      setSubmissions(createEmptySubmissions());
    }
  }, [storageKey]);

  const handleFileUpload = (reviewKey, slotKey, slotTitle, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const nextFile = {
        name: file.name,
        size: file.size,
        sizeFormatted: formatFileSize(file.size),
        type: file.type,
        dataUrl: typeof reader.result === "string" ? reader.result : undefined,
        uploadedAt: new Date().toLocaleString(),
      };
      setSubmissions((prev) => {
        const nextState = {
          ...prev,
          [reviewKey]: {
            ...prev[reviewKey],
            files: {
              ...prev[reviewKey]?.files,
              [slotKey]: nextFile,
            },
            submittedAt: null,
          },
        };
        persistSubmissions(storageKey, nextState);
        return nextState;
      });
      showToast(`${slotTitle} uploaded: ${file.name}`, "success");
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = (reviewKey, slotKey) => {
    setSubmissions((prev) => {
      const nextFiles = { ...(prev[reviewKey]?.files || {}) };
      delete nextFiles[slotKey];
      const nextState = {
        ...prev,
        [reviewKey]: {
          ...prev[reviewKey],
          files: nextFiles,
          submittedAt: null,
        },
      };
      persistSubmissions(storageKey, nextState);
      return nextState;
    });
  };

  const handleDownloadFile = (file) => {
    if (!file?.dataUrl) return;
    const link = document.createElement("a");
    link.href = file.dataUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmitSection = (section) => {
    const currentFiles = submissions[section.reviewKey]?.files || {};
    const missingSlots = section.slots.filter((slot) => !currentFiles[slot.key]);
    if (missingSlots.length > 0) {
      showToast(
        `Please upload ${missingSlots.map((s) => s.title).join(", ")} before submitting ${section.badge}.`,
        "error"
      );
      return;
    }

    const timestamp = new Date().toLocaleString();
    setSubmissions((prev) => {
      const nextState = {
        ...prev,
        [section.reviewKey]: {
          ...prev[section.reviewKey],
          submittedAt: timestamp,
        },
      };
      persistSubmissions(storageKey, nextState);
      return nextState;
    });

    if (userTeam?.id && uploadTeamProjectDocument) {
      section.slots.forEach((slot) => {
        const uploaded = currentFiles[slot.key];
        uploadTeamProjectDocument(userTeam.id, {
          name: `${section.badge} - ${slot.title}: ${uploaded.name}`,
          type: slot.title,
          size: uploaded.sizeFormatted,
          reviewPhase: section.badge,
        });
      });
    }

    showToast(`${section.badge} documents submitted successfully!`, "success");
  };

  return (
    <div className="animate-fade-in w-full max-w-[1600px] mx-auto space-y-8 pb-20">
      
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="bg-[#FADCC7]/70 p-8 rounded-[24px] text-[#0B2E26] shadow-sm relative overflow-hidden border border-[#FADCC7] flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Decorative dots */}
          <div className="absolute top-6 right-12 w-3 h-3 rounded-full bg-[#FF5F38]"></div>
          <div className="absolute -bottom-3 left-16 w-8 h-8 rounded-full bg-[#FF5F38]/40"></div>

          <div className="relative z-10">
            <h2 className="text-2xl sm:text-3xl font-black text-[#111827] flex items-center gap-2 mb-1.5">Capstone Phase 3 Evaluation</h2>
            <p className="text-sm sm:text-base font-medium text-[#0B2E26]/75 max-w-2xl">Final Project Evaluation</p>
          </div>
          
          <div className="relative z-10 bg-white/60 px-5 py-3 rounded-xl border border-white flex flex-col items-end">
            <p className="text-xs font-bold text-[#FF5F38] uppercase tracking-wider mb-1">Total Weight</p>
            <p className="text-lg font-bold text-[#0B2E26]">{evaluationData.summary.total} <span className="text-sm">Marks</span></p>
          </div>
        </div>
      </div>

      {/* Marks Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center justify-between hover:border-[#FF5F38] hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-xl bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center border border-[#FADCC7]">
               <Target className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-slate-500 uppercase">CA</p>
               <p className="text-xl font-bold text-[#111827]">{evaluationData.summary.ca} <span className="text-sm font-medium text-slate-500">Marks</span></p>
             </div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center justify-between hover:border-[#FF5F38] hover:shadow-md transition-all duration-300">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-xl bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center border border-[#FADCC7]">
               <Target className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-slate-500 uppercase">ESE</p>
               <p className="text-xl font-bold text-[#111827]">{evaluationData.summary.ese} <span className="text-sm font-medium text-slate-500">Marks</span></p>
             </div>
          </div>
        </div>
        <div className="bg-[#FF5F38] p-5 rounded-[24px] shadow-md flex items-center justify-between relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-10">
             <Award className="w-24 h-24 text-white" />
          </div>
          <div className="flex items-center gap-4 relative z-10">
             <div className="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
               <Award className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-white/90 uppercase">Total Evaluation</p>
               <p className="text-2xl font-bold text-white">{evaluationData.summary.total} <span className="text-sm font-medium text-white/80">Marks</span></p>
             </div>
          </div>
        </div>
      </div>

      {/* Project Reviews Section */}
      <div className="pt-4">
        <div className="flex items-end justify-between mb-6 px-2">
          <h2 className="text-lg font-bold text-[#111827]">Project Evaluation</h2>
          <span className="bg-[#FFF8F4] text-[#D94625] border border-[#FADCC7] px-3 py-1 rounded-full font-bold text-xs">2 Reviews</span>
        </div>
        
        <div className="space-y-5">
          {evaluationData.reviews.map((review) => (
            <div
              key={review.id}
              className="bg-white rounded-[24px] border border-[#EADBD0] shadow-sm overflow-hidden hover:shadow-lg hover:border-[#FF5F38] transition-all duration-300 flex flex-col group"
            >
              <div className="px-6 py-4 border-b border-[#FADCC7] bg-[#FFF8F4] flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#111827]">{review.title}</h3>
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{review.phaseTag}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-3 py-1 bg-[#FFDAC5] text-[#D94625] font-bold text-xs rounded-full whitespace-nowrap">
                    {review.totalMarks} Marks
                  </span>
                  <CheckCircle className="w-5 h-5 text-[#FF5F38]/60 group-hover:text-[#FF5F38] transition-colors" />
                </div>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {review.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.id}
                      className="h-full flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#EADBD0] shadow-2xs hover:bg-[#FFF8F4] hover:border-[#FADCC7] transition-all"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#0B2E26]/5 flex items-center justify-center text-[#FF5F38] shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] text-sm leading-snug">{item.title}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold">
                              <MapPin className="w-3 h-3 text-[#FF5F38]" />
                              {item.mode}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold">
                              Weightage: {item.weightage}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="px-3 py-1.5 bg-[#FFF8F4] border border-[#FADCC7] rounded-xl font-black text-[#D94625] shrink-0 text-xs whitespace-nowrap">
                        {item.marks} Marks
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-3.5 bg-[#0B2E26] text-white flex items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-xs tracking-wide text-emerald-100/80 uppercase">
                    {review.title} Total
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-200/80">
                    • Weightage: {review.totalWeightage}
                  </span>
                </div>
                <span className="text-base sm:text-lg font-black text-[#FFDAC5] whitespace-nowrap">
                  {review.totalMarks} Marks
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review 1 & Review 2 Separate Document Submissions */}
      <div className="pt-4">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-6 px-2">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Document Submissions</h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Submit required evaluation documents separately for Review 1 and Review 2.
            </p>
          </div>
          <span className="bg-[#FFF8F4] text-[#D94625] border border-[#FADCC7] px-3 py-1 rounded-full font-bold text-xs">
            2 Review Phases
          </span>
        </div>

        <div className="space-y-5">
          {REVIEW_SUBMISSION_SECTIONS.map((section) => (
            <ReviewSubmissionCard
              key={section.reviewKey}
              section={section}
              sectionState={submissions[section.reviewKey]}
              onFileUpload={handleFileUpload}
              onRemoveFile={handleRemoveFile}
              onDownloadFile={handleDownloadFile}
              onSubmitSection={handleSubmitSection}
            />
          ))}
        </div>
      </div>

    </div>
  );
}
