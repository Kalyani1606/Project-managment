"useclient";

import React, { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import {
  MessageSquareQuote,
  Send,
  X,
  Bot,
  User,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  HelpCircle,
  MessageCircle,
  Building,
  GraduationCap,
  AlertCircle,
  CornerDownRight,
  Filter,
  PlusCircle,
  Phone
} from 'lucide-react';

const QUICK_PROMPTS = [
  { label: '📝 Literature Survey formatting', subject: 'Literature survey documentation query', message: 'Hello Professor, could you please clarify the specific IEEE formatting guidelines for citing literature survey papers in our report?' },
  { label: '📅 Next Review Schedule', subject: 'Next review presentation date query', message: 'Respected Sir/Madam, could you please confirm the exact dates and venue for our upcoming review evaluation?' },
  { label: '⚙️ Working Demo Requirements', subject: 'Prototype demonstration requirements', message: 'Do we need to present live running code during the review or is a recorded demo video acceptable?' },
  { label: '📊 Grading Rubric details', subject: 'Query on CIA marking criteria', message: 'Could you share how the marks are divided between individual viva defense and the working prototype demo?' }
];

const QUERY_CATEGORIES = [
  'Project Guidance',
  'Review & Viva Defense',
  'Topic & Domain Approval',
  'Documentation & Thesis',
  'Evaluation & Marks',
  'General Inquiry'
];

export default function StudentQueryChatbot() {
  const { data, sendStudentQuery } = useApp();
  const { user } = useAuth();
  const { showToast } = useNotification();

  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState('chat'); // 'chat' | 'compose'
  const [selectedRecipient, setSelectedRecipient] = useState('MENTOR'); // 'MENTOR' | 'COORDINATOR'
  const [selectedCategory, setSelectedCategory] = useState(QUERY_CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Student details resolution
  const studentEmail = user?.email || data.studentProfile?.email || 'student@university.edu';
  const studentName = user?.name || data.studentProfile?.fullName || 'Student';
  const studentPhone = user?.studentProfile?.phoneNumber || user?.phoneNumber || data.studentProfile?.phone || '+91 97410 65839';
  
  const userTeam = data.teams.find(t =>
    (t.leaderEmail && studentEmail && t.leaderEmail.toLowerCase() === studentEmail.toLowerCase()) ||
    (t.members && studentEmail && t.members.some(m => m.email && m.email.toLowerCase() === studentEmail.toLowerCase()))
  );

  const assignedMentorName = userTeam?.mentorName || data.mentorProfile?.fullName || 'Faculty Mentor';
  const coordinatorName = data.coordinatorProfile?.fullName || 'Dr. Marcus Sterling';

  // Filter queries relevant to this student
  const studentQueries = useMemo(() => {
    const list = data.studentQueries || [];
    return list.filter(q => 
      q.studentEmail === studentEmail || 
      (userTeam && q.teamId === userTeam.id)
    );
  }, [data.studentQueries, studentEmail, userTeam]);

  // Count unread replies
  const answeredQueriesCount = studentQueries.filter(q => q.status === 'ANSWERED').length;

  const handleQuickPromptClick = (prompt) => {
    setSubject(prompt.subject);
    setMessage(prompt.message);
    setActiveView('compose');
  };

  const handleSendQuery = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      showToast('Please enter both subject and your doubt message.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      sendStudentQuery({
        studentName,
        studentEmail,
        studentPhone,
        teamId: userTeam?.id || 'TEAM-GENERAL',
        teamName: userTeam?.name || 'Academic Project Team',
        semester: userTeam?.currentSemester || '6th Semester',
        targetRole: selectedRecipient,
        targetName: selectedRecipient === 'MENTOR' ? assignedMentorName : coordinatorName,
        category: selectedCategory,
        subject: subject.trim(),
        message: message.trim(),
      });

      showToast(`Your query has been sent to ${selectedRecipient === 'MENTOR' ? 'Faculty Mentor' : 'Project Coordinator'}!`, 'success');
      setSubject('');
      setMessage('');
      setActiveView('chat');
    } catch (err) {
      showToast('Failed to send query. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* ─── 1. FLOATING CHAT LAUNCHER BUTTON (Bottom-Right) ─── */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        {!isOpen && (
          <div className="hidden md:flex items-center gap-2 bg-[#0A1628]/95 text-white px-3.5 py-2 rounded-2xl shadow-xl text-xs font-bold border border-white/10 animate-bounce duration-1000">
            <Sparkles className="w-3.5 h-3.5 text-[#FF5F38]" />
            <span>Have a Doubt? Ask Faculty</span>
          </div>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative bg-gradient-to-r from-[#FF5F38] via-[#FF6F48] to-[#E54D26] hover:from-[#E54D26] hover:to-[#FF5F38] text-white p-4 sm:px-5 sm:py-3.5 rounded-full shadow-2xl hover:shadow-orange-500/30 flex items-center gap-2.5 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer border-2 border-white/40"
          aria-label="Open Academic Query Chatbot"
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
          </span>

          <MessageSquareQuote className="w-5 h-5 text-white" />
          <span className="hidden sm:inline font-black text-xs tracking-wide">
            Ask Query / Doubts
          </span>

          {answeredQueriesCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-[#0B2E26] text-white text-[10px] font-mono font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
              {answeredQueriesCount}
            </span>
          )}
        </button>
      </div>

      {/* ─── 2. CHATBOT WINDOW DIALOG ─── */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[94vw] sm:w-[440px] max-w-[440px] h-[610px] max-h-[85vh] bg-white rounded-[28px] shadow-2xl border border-[#EADBD0] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          
          {/* Top Header */}
          <div className="bg-gradient-to-r from-[#0A1628] via-[#111e36] to-[#0A1628] text-white p-4 sm:p-5 flex items-center justify-between border-b border-white/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center shadow-md">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-white">Academic Doubts Desk</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <p className="text-[11px] text-slate-300 font-medium">
                  Direct line to Mentors &amp; Coordinators
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              title="Close Chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Bar inside Chat Widget */}
          <div className="bg-[#FAF2EC] px-4 py-2.5 border-b border-[#EADBD0] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#EADBD0] shadow-2xs">
              <button
                onClick={() => setActiveView('chat')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'chat'
                    ? 'bg-[#FF5F38] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                My Doubts ({studentQueries.length})
              </button>
              <button
                onClick={() => setActiveView('compose')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  activeView === 'compose'
                    ? 'bg-[#FF5F38] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New Doubt</span>
              </button>
            </div>

            <div className="text-[10px] text-slate-500 font-mono font-semibold truncate max-w-[150px]">
              {userTeam?.name || 'Project Team'}
            </div>
          </div>

          {/* ─── VIEW 1: MY DOUBTS STREAM & THREADS ─── */}
          {activeView === 'chat' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF2EC]/30">
              
              {/* Quick Prompt Carousel if few queries */}
              {studentQueries.length < 3 && (
                <div className="bg-white p-3.5 rounded-2xl border border-[#EADBD0] shadow-2xs space-y-2">
                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF5F38]" />
                    <span>Frequently Asked Questions:</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {QUICK_PROMPTS.map((p, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleQuickPromptClick(p)}
                        className="text-left px-2.5 py-1.5 bg-[#FAF2EC] hover:bg-[#FF5F38]/10 text-slate-700 hover:text-[#FF5F38] rounded-xl text-[11px] font-medium transition flex items-center justify-between group cursor-pointer border border-transparent hover:border-[#FF5F38]/30"
                      >
                        <span className="truncate">{p.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Queries List */}
              {studentQueries.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-3">
                  <MessageCircle className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                  <div>
                    <h4 className="text-sm font-bold text-slate-700">No doubts posted yet</h4>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
                      Click below or choose a prompt to ask your mentor or coordinator a question.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveView('compose')}
                    className="px-4 py-2 bg-[#FF5F38] text-white text-xs font-bold rounded-xl shadow-sm hover:bg-[#E54D26] transition cursor-pointer"
                  >
                    + Ask First Doubt
                  </button>
                </div>
              ) : (
                studentQueries.map(q => {
                  const isAnswered = q.status === 'ANSWERED' || (q.replies && q.replies.length > 0);
                  const isMentorTarget = q.targetRole === 'MENTOR';

                  return (
                    <div
                      key={q.id}
                      className="bg-white rounded-2xl border border-[#EADBD0] p-4 shadow-sm space-y-3 transition hover:shadow-md"
                    >
                      {/* Top Query Meta */}
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                            isMentorTarget
                              ? 'bg-orange-100 text-[#FF5F38]'
                              : 'bg-indigo-100 text-indigo-700'
                          }`}>
                            {isMentorTarget ? <GraduationCap className="w-3 h-3" /> : <Building className="w-3 h-3" />}
                            {isMentorTarget ? 'Faculty Mentor' : 'Project Coordinator'}
                          </span>

                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                            {q.category}
                          </span>
                        </div>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono flex items-center gap-1 ${
                          isAnswered
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isAnswered ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Answered</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Pending</span>
                            </>
                          )}
                        </span>
                      </div>

                      {/* Question Details */}
                      <div>
                        <h4 className="text-xs font-black text-[#111827] leading-snug">
                          {q.subject}
                        </h4>
                        <p className="text-xs text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap bg-[#FAF2EC]/50 p-2.5 rounded-xl border border-[#EADBD0]/50">
                          {q.message}
                        </p>
                        <div className="text-[10px] text-slate-400 font-mono mt-1 text-right">
                          Asked on {new Date(q.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      {/* Faculty Responses */}
                      {q.replies && q.replies.length > 0 && (
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          {q.replies.map(rep => (
                            <div
                              key={rep.id}
                              className="bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{rep.responderName}</span>
                                  <span className="text-[10px] text-emerald-700 font-normal">
                                    ({rep.responderRole})
                                  </span>
                                </div>
                                <span className="text-[9px] font-mono text-emerald-700">
                                  {new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-xs text-emerald-950 leading-relaxed font-medium">
                                {rep.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {!isAnswered && (
                        <div className="text-[11px] text-amber-800 bg-amber-50/70 p-2 rounded-xl flex items-center gap-1.5 font-medium border border-amber-200/50">
                          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Awaiting response from {q.targetName}. You will receive an alert once replied.</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ─── VIEW 2: COMPOSE NEW DOUBT FORM ─── */}
          {activeView === 'compose' && (
            <form onSubmit={handleSendQuery} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-white flex flex-col justify-between">
              
              <div className="space-y-3.5">
                {/* 1. Recipient Toggle */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Send Doubt Directly To:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRecipient('MENTOR')}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        selectedRecipient === 'MENTOR'
                          ? 'bg-[#FF5F38]/10 border-[#FF5F38] text-[#111827] shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black">
                        <GraduationCap className={`w-4 h-4 ${selectedRecipient === 'MENTOR' ? 'text-[#FF5F38]' : 'text-slate-400'}`} />
                        <span>Faculty Mentor</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium mt-0.5 truncate">
                        {assignedMentorName}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedRecipient('COORDINATOR')}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        selectedRecipient === 'COORDINATOR'
                          ? 'bg-indigo-50 border-indigo-500 text-[#111827] shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black">
                        <Building className={`w-4 h-4 ${selectedRecipient === 'COORDINATOR' ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <span>Coordinator</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium mt-0.5 truncate">
                        {coordinatorName}
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Category Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Doubt Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF5F38]"
                  >
                    {QUERY_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Subject */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Subject / Topic of Doubt *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Help needed with dataset training parameters"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#FF5F38]"
                  />
                </div>

                {/* 4. Detailed Message */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Describe your question in detail *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide details about your query, obstacle, or guidance requested..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#FF5F38] resize-none"
                  />
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-[#EADBD0] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveView('chat')}
                  className="px-4 py-2 border border-slate-300 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Sending...' : `Send to ${selectedRecipient === 'MENTOR' ? 'Mentor' : 'Coordinator'}`}</span>
                </button>
              </div>

            </form>
          )}

          {/* Quick Chat Footer Bar when on Chat View */}
          {activeView === 'chat' && (
            <div className="p-3 bg-white border-t border-[#EADBD0] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[10px] text-slate-500 font-medium">
                Targeting: <strong>{assignedMentorName}</strong> (Mentor) &bull; <strong>{coordinatorName}</strong>
              </span>
              <button
                onClick={() => setActiveView('compose')}
                className="px-3 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-[11px] font-black rounded-xl shadow-xs transition flex items-center gap-1 cursor-pointer"
              >
                <PlusCircle className="w-3 h-3" />
                <span>Ask Doubt</span>
              </button>
            </div>
          )}

        </div>
      )}
    </>
  );
}
