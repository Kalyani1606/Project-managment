import React from 'react';
import ProjectEvaluationCards from '../common/ProjectEvaluationCards';

export default function EighthSemesterReview({ userTeam = null }) {
  return (
    <div className="animate-fade-in w-full max-w-[1600px] mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="bg-[#FADCC7]/70 p-8 rounded-[24px] text-[#0B2E26] shadow-sm relative overflow-hidden border border-[#FADCC7] flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Decorative dots */}
          <div className="absolute top-6 right-12 w-3 h-3 rounded-full bg-[#FF5F38]" />
          <div className="absolute -bottom-3 left-16 w-8 h-8 rounded-full bg-[#FF5F38]/40" />

          <div className="relative z-10">
            <h2 className="text-2xl sm:text-3xl font-black text-[#111827] flex items-center gap-2 mb-1.5">
              Capstone Phase 3 Evaluation
            </h2>
            <p className="text-sm sm:text-base font-medium text-[#0B2E26]/75 max-w-2xl">
              Final Project Evaluation
            </p>
          </div>

          <div className="relative z-10 bg-white/60 px-5 py-3 rounded-xl border border-white flex flex-col items-end">
            <p className="text-xs font-bold text-[#FF5F38] uppercase tracking-wider mb-1">Total Weight</p>
            <p className="text-lg font-bold text-[#0B2E26]">
              250 <span className="text-sm">Marks</span>
            </p>
          </div>
        </div>
      </div>

      {/* Review 1 & Review 2 Cards + Document Uploads (Same 250-Mark Format as Phase 1 & Phase 2) */}
      <ProjectEvaluationCards phaseKey="phase3" showHeader={false} userTeam={userTeam} />
    </div>
  );
}
