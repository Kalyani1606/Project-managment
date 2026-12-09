"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { useNotification } from "@/context/NotificationContext";
import {
  Award,
  BarChart,
  BookOpen,
  CheckCircle2,
  FileText,
  Info,
  Mic,
  MonitorPlay,
  Presentation,
  Target,
  Trash2,
  Upload,
} from "lucide-react";

const PROJECT_REVIEW_PHASES = [
  {
    key: "review1",
    title: "Review 1 (CIA)",
    badge: "125 Marks",
    totalMarks: 125,
    subtitle: "Offline • Continuous Internal Assessment",
    completeLabel: "Complete Review 1 (CIA)",
    items: [
      { id: 1, title: "Project Planning and Proposal", mode: "Offline", marks: 30, icon: Target },
      { id: 2, title: "Literature Survey", mode: "Offline", marks: 20, icon: BookOpen },
      { id: 3, title: "Implementation and Progress Monitoring", mode: "Offline", marks: 50, icon: BarChart },
      { id: 4, title: "Presentation & Report", mode: "Offline", marks: 25, icon: Presentation },
    ],
    documents: [
      { fieldKey: "report", label: "Review 1 Report", uploadText: "Upload Report", accept: ".pdf,.doc,.docx", hint: "PDF / DOCX" },
      { fieldKey: "ppt", label: "Presentation (PPT)", uploadText: "Upload PPT", accept: ".ppt,.pptx,.pdf", hint: "PPT / PPTX / PDF" },
    ],
  },
  {
    key: "review2",
    title: "Review 2 (ESE)",
    badge: "125 Marks",
    totalMarks: 125,
    subtitle: "Offline • End Semester Examination",
    completeLabel: "Complete Review 2 (ESE)",
    items: [
      { id: 1, title: "Viva voce", mode: "Offline", marks: 62.5, icon: Mic },
      { id: 2, title: "Final Project Presentation", mode: "Offline", marks: 62.5, icon: MonitorPlay },
    ],
    documents: [
      { fieldKey: "implementationPaper", label: "Implementation Paper", uploadText: "Upload Paper", accept: ".pdf,.doc,.docx", hint: "PDF / DOCX" },
      { fieldKey: "finalReport", label: "Final Project Report", uploadText: "Upload Final Report", accept: ".pdf,.doc,.docx", hint: "PDF / DOCX" },
      { fieldKey: "finalPpt", label: "Final PPT", uploadText: "Upload PPT", accept: ".ppt,.pptx,.pdf", hint: "PPT / PPTX / PDF" },
    ],
  },
];

function createEmptyReviewState() {
  return {
    review1: { files: {}, completed: false, completedAt: null },
    review2: { files: {}, completed: false, completedAt: null },
  };
}

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file || file.size > 2 * 1024 * 1024) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function ProjectEvaluationCards({
  phaseKey = "phase1",
  title = "Capstone Phase 1 Evaluation",
  badgeLabel = "250 Marks Total",
  showHeader = true,
  userTeam = null,
}) {
  const { uploadTeamProjectDocument, upsertTeamFromServer } = useApp();
  const notificationCtx = useNotification();
  const showToast = notificationCtx?.showToast;

  const storageKey = `project_evaluation_${phaseKey}_${userTeam?.id || "default"}`;
  const [reviewState, setReviewState] = useState(createEmptyReviewState);
  const reviewStateRef = React.useRef(reviewState);
  const pendingSlotsRef = React.useRef(new Map()); // `${reviewKey}:${fieldKey}` -> meta | null
  const recentlyConfirmedRef = React.useRef(new Map()); // `${reviewKey}:${fieldKey}` -> { meta, ts }
  const syncQueueRef = React.useRef(Promise.resolve());
  const [uploadingSlots, setUploadingSlots] = useState({});

  const persistState = (nextOrUpdater) => {
    setReviewState((prev) => {
      const next = typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      reviewStateRef.current = next;
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        try {
          const strip = (files = {}) =>
            Object.fromEntries(
              Object.entries(files).map(([k, f]) => [
                k,
                f ? { name: f.name, sizeFormatted: f.sizeFormatted, uploadedAt: f.uploadedAt } : null,
              ])
            );
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              review1: { ...next.review1, files: strip(next.review1?.files) },
              review2: { ...next.review2, files: strip(next.review2?.files) },
            })
          );
        } catch {
          // Ignore if unavailable
        }
      }
      return next;
    });
  };

  useEffect(() => {
    let base = createEmptyReviewState();
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        base = {
          review1: parsed.review1 || { files: {}, completed: false, completedAt: null },
          review2: parsed.review2 || { files: {}, completed: false, completedAt: null },
        };
      }
    } catch {
      base = createEmptyReviewState();
    }

    // Hydrate uploaded review documents from Supabase team state while preserving any in-flight uploads
    const serverDocs = Array.isArray(userTeam?.documents) ? userTeam.documents : [];
    if (userTeam?.dbId) {
      const hydrated = {
        review1: { files: {}, completed: base.review1.completed, completedAt: base.review1.completedAt },
        review2: { files: {}, completed: base.review2.completed, completedAt: base.review2.completedAt },
      };
      for (const doc of serverDocs) {
        if (doc.phaseKey && doc.phaseKey !== phaseKey) continue;
        if (doc.reviewKey === "review1" || doc.reviewKey === "review2") {
          if (doc.fieldKey) {
            hydrated[doc.reviewKey].files[doc.fieldKey] = {
              name: doc.fileName || doc.name || doc.title,
              sizeFormatted: doc.size || "Uploaded",
              uploadedAt: doc.uploadedAt || doc.date || "",
            };
          }
        }
      }
      pendingSlotsRef.current.forEach((pendingMeta, slotKey) => {
        const [rk, fk] = slotKey.split(":");
        if (!rk || !fk || !hydrated[rk]) return;
        if (pendingMeta) {
          hydrated[rk].files[fk] = pendingMeta;
        } else {
          delete hydrated[rk].files[fk];
        }
      });
      const now = Date.now();
      recentlyConfirmedRef.current.forEach((entry, slotKey) => {
        if (!entry || now - entry.ts > 20000) {
          recentlyConfirmedRef.current.delete(slotKey);
          return;
        }
        const [rk, fk] = slotKey.split(":");
        if (!rk || !fk || !hydrated[rk] || pendingSlotsRef.current.has(slotKey)) return;
        if (entry.meta && hydrated[rk].files[fk]?.name === entry.meta.name) {
          recentlyConfirmedRef.current.delete(slotKey);
        } else if (entry.meta && !hydrated[rk].files[fk]) {
          hydrated[rk].files[fk] = entry.meta;
        } else if (entry.meta === null && hydrated[rk].files[fk]) {
          delete hydrated[rk].files[fk];
        }
      });
      reviewStateRef.current = hydrated;
      setReviewState(hydrated);
    } else {
      reviewStateRef.current = base;
      setReviewState(base);
    }
  }, [storageKey, userTeam?.dbId, userTeam?.documents]);

  const queueServerMutation = (slotKey, bodyPayload) => {
    const teamKey = userTeam?.dbId || userTeam?.id;
    if (!teamKey || !userTeam?.dbId) {
      pendingSlotsRef.current.delete(slotKey);
      return Promise.resolve(true);
    }
    const run = async () => {
      try {
        const res = await fetch(`/api/teams/${encodeURIComponent(teamKey)}/project`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload?.error || "Failed to save document");
        }
        const metaBeforeDelete = pendingSlotsRef.current.get(slotKey);
        pendingSlotsRef.current.delete(slotKey);
        recentlyConfirmedRef.current.set(slotKey, {
          meta: metaBeforeDelete === undefined ? null : metaBeforeDelete,
          ts: Date.now(),
        });
        if (payload?.team && upsertTeamFromServer) {
          upsertTeamFromServer(payload.team);
        }
        return true;
      } catch (err) {
        pendingSlotsRef.current.delete(slotKey);
        console.warn("Failed to sync review document to server:", err);
        if (showToast) {
          showToast(err?.message || "Failed to save document to server. Please try again.", "error");
        }
        return false;
      }
    };
    const nextPromise = syncQueueRef.current.then(run, run);
    syncQueueRef.current = nextPromise;
    return nextPromise;
  };

  const handleFileUpload = async (reviewKey, fieldKey, docLabel, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const slotKey = `${reviewKey}:${fieldKey}`;
    const uploadedAt = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const sizeFormatted = formatFileSize(file.size);
    const meta = {
      name: file.name,
      sizeFormatted,
      uploadedAt,
    };

    pendingSlotsRef.current.set(slotKey, meta);
    setUploadingSlots((prev) => ({ ...prev, [slotKey]: true }));
    try {
      persistState((prev) => ({
        ...prev,
        [reviewKey]: {
          ...prev[reviewKey],
          files: {
            ...(prev[reviewKey]?.files || {}),
            [fieldKey]: meta,
          },
        },
      }));

      const dataUrl = await readFileAsDataUrl(file);
      const reviewPhaseLabel = reviewKey === "review1" ? "Review 1 (CIA)" : "Review 2 (ESE)";
      const docRecord = {
        id: `RDOC-${phaseKey}-${reviewKey}-${fieldKey}`,
        title: `${reviewKey === "review1" ? "Review 1" : "Review 2"} - ${docLabel}: ${file.name}`,
        fileName: file.name,
        name: `${reviewKey === "review1" ? "Review 1" : "Review 2"} - ${docLabel}: ${file.name}`,
        type: docLabel,
        reviewId: reviewPhaseLabel,
        reviewPhase: reviewPhaseLabel,
        phaseKey,
        reviewKey,
        fieldKey,
        size: sizeFormatted,
        date: uploadedAt,
        uploadedAt,
        dataUrl: dataUrl || undefined,
      };

      if (userTeam?.id && uploadTeamProjectDocument) {
        const { dataUrl: _omit, ...metaDocRecord } = docRecord;
        uploadTeamProjectDocument(userTeam.id, { ...metaDocRecord, hasDataUrl: Boolean(dataUrl) });
      }

      const ok = await queueServerMutation(slotKey, { upsertProjectDocument: docRecord });
      if (ok && showToast) {
        showToast(`${docLabel} "${file.name}" uploaded & synced!`, "success");
      }
    } finally {
      setUploadingSlots((prev) => {
        const next = { ...prev };
        delete next[slotKey];
        return next;
      });
    }
  };

  const handleRemoveFile = async (reviewKey, fieldKey) => {
    const slotKey = `${reviewKey}:${fieldKey}`;
    const docId = `RDOC-${phaseKey}-${reviewKey}-${fieldKey}`;
    pendingSlotsRef.current.set(slotKey, null);

    persistState((prev) => {
      const updatedFiles = { ...(prev[reviewKey]?.files || {}) };
      delete updatedFiles[fieldKey];
      return {
        ...prev,
        [reviewKey]: {
          ...prev[reviewKey],
          files: updatedFiles,
        },
      };
    });

    if (userTeam?.dbId) {
      await queueServerMutation(slotKey, { removeProjectDocumentId: docId });
    } else {
      pendingSlotsRef.current.delete(slotKey);
    }
  };

  const handleCompleteReview = (phase) => {
    const timestamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    persistState({
      ...reviewState,
      [phase.key]: {
        ...reviewState[phase.key],
        completed: true,
        completedAt: timestamp,
      },
    });
    if (showToast) {
      showToast(`${phase.title} marked as completed!`, "success");
    }
  };

  return (
    <div className="space-y-6">
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#111827]">{title}</h2>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FEECE5] text-[#D94625] text-xs font-bold rounded-full">
            <Info className="w-3.5 h-3.5" /> {badgeLabel}
          </div>
        </div>
      )}

      {/* Top Summary Bar (Review 1: 125 + Review 2: 125 = Total: 250) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center justify-between hover:border-[#FF5F38]/50 transition-all">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center border border-[#FADCC7]">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Review 1 (CIA)</p>
              <p className="text-xl font-bold text-[#111827]">
                125 <span className="text-sm font-medium text-slate-500">Marks</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center justify-between hover:border-[#FF5F38]/50 transition-all">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center border border-[#FADCC7]">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Review 2 (ESE)</p>
              <p className="text-xl font-bold text-[#111827]">
                125 <span className="text-sm font-medium text-slate-500">Marks</span>
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#FF5F38] p-5 rounded-[24px] shadow-md flex items-center justify-between relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-10">
            <Award className="w-24 h-24 text-white" />
          </div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-white/90 uppercase">Total Evaluation</p>
              <p className="text-2xl font-bold text-white">
                250 <span className="text-sm font-medium text-white/80">Marks</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Internship-Style Review Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-6 lg:gap-8">
        {PROJECT_REVIEW_PHASES.map((phase) => {
          const phaseState = reviewState[phase.key] || { files: {}, completed: false, completedAt: null };
          const filesMap = phaseState.files || {};
          const uploadedCount = phase.documents.filter((d) => Boolean(filesMap[d.fieldKey])).length;

          return (
            <div
              key={phase.key}
              className="h-full bg-white rounded-3xl border border-[#EADBD0] shadow-sm overflow-hidden hover:shadow-md hover:border-[#FF5F38] transition-all duration-300 flex flex-col"
            >
              {/* Card Header */}
              <div className="p-6 border-b border-[#FADCC7] bg-[#FFF8F4] flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-[#111827]">{phase.title}</h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">{phase.subtitle}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-3 py-1 bg-[#FFDAC5] text-[#D94625] font-bold text-xs rounded-full">
                    {phase.badge}
                  </span>
                  {phaseState.completed && (
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold text-[11px] rounded-full">
                      ✓ Done
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
                {/* Evaluation Criteria Rows (matched min-height keeps Submit Documents aligned across both cards) */}
                <div className="space-y-2.5 md:min-h-[252px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Evaluation Criteria
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {phase.items.length} Components
                    </span>
                  </div>
                  {phase.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white border border-[#EADBD0] hover:border-[#FF5F38]/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-[#FFF8F4] flex items-center justify-center text-[#FF5F38] border border-[#FADCC7]/60 shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="text-sm font-bold text-[#111827] leading-snug">
                              {item.title}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 shrink-0">
                              {item.mode}
                            </span>
                          </div>
                        </div>
                        <span className="min-w-[64px] text-center px-3 py-1 bg-[#FFF8F4] border border-[#FADCC7] rounded-xl font-bold text-[#D94625] shrink-0 text-xs whitespace-nowrap">
                          {item.marks} M
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Submit Documents Block (matched min-height keeps Footers aligned evenly across both cards) */}
                <div className="space-y-2.5 pt-3 border-t border-[#EADBD0]/70 md:min-h-[248px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                      Submit Documents
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {uploadedCount} / {phase.documents.length} Uploaded
                    </span>
                  </div>

                  {phase.documents.map((doc) => {
                    const existingFile = filesMap[doc.fieldKey];
                    const slotKey = `${phase.key}:${doc.fieldKey}`;
                    const isUploading = Boolean(uploadingSlots[slotKey]);
                    return (
                      <div
                        key={doc.fieldKey}
                        className="px-3.5 py-2.5 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-[#FF5F38] shrink-0" />
                            <span>{doc.label}</span>
                          </div>
                          {existingFile ? (
                            <div className="text-[11px] font-semibold text-emerald-700 truncate mt-0.5">
                              {isUploading ? "Saving..." : `✓ ${existingFile.name} (${existingFile.sizeFormatted})`}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {doc.hint}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="w-full sm:w-36 justify-center px-3 py-1.5 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span>{isUploading ? "Saving..." : existingFile ? "Replace" : doc.uploadText}</span>
                            <input
                              type="file"
                              accept={doc.accept}
                              disabled={isUploading}
                              onChange={(e) => handleFileUpload(phase.key, doc.fieldKey, doc.label, e)}
                              className="hidden"
                            />
                          </label>
                          {existingFile && (
                            <button
                              type="button"
                              onClick={() => handleRemoveFile(phase.key, doc.fieldKey)}
                              className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-500 border border-[#EADBD0] transition cursor-pointer shrink-0"
                              title={`Remove ${doc.label}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer Status Bar pinned evenly at card bottom */}
                <div className="mt-auto pt-3 border-t border-[#EADBD0]/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-slate-600">
                    {phaseState.completed
                      ? `Completed on ${phaseState.completedAt}`
                      : "Evaluation status: Pending"}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCompleteReview(phase)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer shadow-xs whitespace-nowrap flex items-center gap-1.5 ${
                      phaseState.completed
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-[#0B2E26] hover:bg-[#071f1a] text-white"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{phaseState.completed ? "Completed" : phase.completeLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
