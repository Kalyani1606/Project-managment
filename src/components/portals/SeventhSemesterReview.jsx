import React from 'react';
import { Calendar, User, FileText, CheckCircle, BarChart, Info, Users } from 'lucide-react';
import ProjectEvaluationCards from '../common/ProjectEvaluationCards';

const evaluationData = {
  schedule: {
    dates: "To be announced",
    conductedOn: "To be announced",
    reviewedBy: "To be assigned"
  }
};
// Helper icon
function Book(props) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
}

export default function SeventhSemesterReview({ userTeam }) {
  return (
    <div className="animate-fade-in w-full max-w-[1600px] mx-auto space-y-6">
      
      {/* Header & Breadcrumbs */}
      <div className="flex flex-col gap-2 mb-8">

        <div className="bg-[#FADCC7]/70 p-8 rounded-[24px] text-[#0B2E26] shadow-sm relative overflow-hidden border border-[#FADCC7]">
          {/* Decorative dots from reference */}
          <div className="absolute top-6 right-12 w-3 h-3 rounded-full bg-[#FF5F38]"></div>
          <div className="absolute -bottom-3 left-16 w-8 h-8 rounded-full bg-[#FF5F38]/40"></div>

          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
            <BarChart className="w-48 h-48 text-[#FF5F38]" />
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl sm:text-3xl font-black text-[#111827] flex items-center gap-2 mb-1.5">Capstone Phase 2 Evaluation</h2>
            <p className="text-sm sm:text-base font-medium text-[#0B2E26]/75 max-w-2xl">Project Review & Evaluation. Secure your grades by completing both review phases successfully.</p>
          </div>
        </div>
      </div>

      {/* Review Cards & 250-Mark Criteria */}
      <ProjectEvaluationCards
        phaseKey="phase2"
        showHeader={false}
        userTeam={userTeam}
      />

      {/* Selected Base Paper */}
      {userTeam?.basePaper && (
        <div className="bg-white rounded-[24px] border border-blue-200 shadow-sm p-6 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
             <Book className="w-48 h-48 text-blue-500" />
          </div>
          <div className="relative z-10 flex items-start gap-4">
             <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
               <FileText className="w-6 h-6" />
             </div>
             <div>
               <h3 className="text-sm font-bold text-blue-600 mb-1 uppercase tracking-wider">Primary Implementation Paper</h3>
               <p className="font-black text-lg text-[#111827] max-w-2xl leading-snug">
                 {userTeam.basePaper.title}
               </p>
               <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5"/> {userTeam.basePaper.authors}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span>{userTeam.basePaper.publication}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span>{userTeam.basePaper.year}</span>
               </div>
             </div>
          </div>
          <div className="relative z-10 shrink-0 self-end md:self-center bg-blue-50 px-4 py-2 border border-blue-100 rounded-lg hidden md:block">
             <p className="text-xs font-bold text-blue-600 flex items-center gap-2">
               <CheckCircle className="w-4 h-4"/> Approved for Capstone
             </p>
          </div>
        </div>
      )}

      {/* Review Schedule / Additional Info */}
      <div className="mt-10">
        <h3 className="text-lg font-bold text-[#111827] mb-4 px-2">Review Schedule</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           {/* Date */}
           <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center gap-4 hover:border-[#FF5F38] transition-colors duration-300 cursor-pointer">
             <div className="w-12 h-12 rounded-full bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center shrink-0 border border-[#FADCC7]">
               <Calendar className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-slate-500 uppercase">Review Dates</p>
               <p className="font-bold text-[#111827] mt-0.5">{userTeam?.reviewDate || evaluationData.schedule.dates}</p>
             </div>
           </div>
           
           {/* Conducted On */}
           <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center gap-4 hover:border-[#FF5F38] transition-colors duration-300 cursor-pointer">
             <div className="w-12 h-12 rounded-full bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center shrink-0 border border-[#FADCC7]">
               <CheckCircle className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-slate-500 uppercase">Review Conducted On</p>
               <p className="font-bold text-[#111827] mt-0.5">{userTeam?.reviewConductedOn || evaluationData.schedule.conductedOn}</p>
             </div>
           </div>

           {/* Reviewed By */}
           <div className="bg-white p-5 rounded-[24px] border border-[#EADBD0] shadow-sm flex items-center gap-4 hover:border-[#FF5F38] transition-colors duration-300 cursor-pointer">
             <div className="w-12 h-12 rounded-full bg-[#FFF8F4] text-[#FF5F38] flex items-center justify-center shrink-0 border border-[#FADCC7]">
               <Users className="w-6 h-6" />
             </div>
             <div>
               <p className="text-xs font-bold text-slate-500 uppercase">Reviewed By</p>
               <p className="font-bold text-[#111827] mt-0.5">{userTeam?.mentorName || evaluationData.schedule.reviewedBy}</p>
             </div>
           </div>
        </div>
      </div>

      {/* Bottom Information Text */}
      <div className="mt-8 p-4 rounded-xl bg-[#FFF8F4] flex items-start gap-3 border border-[#FADCC7]">
         <Info className="w-5 h-5 text-[#FF5F38] shrink-0 mt-0.5" />
         <p className="text-sm font-medium text-[#111827] leading-relaxed">
           <strong className="text-[#D94625]">Review Information:</strong> Review dates, review schedule and faculty/committee details will be updated by the department.
         </p>
      </div>

    </div>
  );
}
