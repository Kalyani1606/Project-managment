import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { MAX_MENTOR_TEAMS, formatAssignedTeamId } from '@/lib/teamCode';
import {
  INTERNSHIP_STORAGE_KEY_PREFIX,
  INTERNSHIP_REVIEW1_CRITERIA,
  INTERNSHIP_REVIEW2_CRITERIA,
  loadStudentInternshipStore,
  dataUrlToBlobUrl,
  hasAnyInternshipUploads,
  getSubmittedInternshipDocuments,
} from '@/lib/internshipStore';
import {
  User,
  Users,
  Pencil,
  Save,
  Building2,
  BookOpen,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Lock,
  Calendar,
  Clock,
  ChevronRight,
  ChevronDown,
  Target,
  FileText,
  AlertCircle,
  Briefcase,
  TrendingUp,
  Check,
  CheckCheck,
  Send,
  Award,
  Upload,
  Layers,
  Sparkles,
  Search,
  Filter,
  Edit3,
  ExternalLink,
  FileCheck2,
  ShieldCheck,
  Phone,
  Mail,
  GraduationCap,
  Menu,
  X,
  Home,
  LogOut,
  Bell,
  ChevronLeft,
  MessageSquareQuote,
  MessageCircle,
  CornerDownRight,
  HelpCircle
} from 'lucide-react';

const PROJECT_STAGES = [
  'Project Selection',
  'Problem Identification',
  'Research & SRS',
  'Planning & Architecture',
  'Design & Prototype',
  'Development',
  'Testing & QA',
  'Documentation',
  'Final Presentation',
  'Final Submission'
];

const SEMESTERS_CONFIG = [
  {
    id: '6th Semester',
    badgeNum: '01',
    badgeBg: 'bg-[#FF5F38]/10 text-[#FF5F38]',
    glowBg: 'bg-yellow-400/20',
    emoji: '📚',
    title: '6th Semester',
    subtitle: 'Approvals & Feasibility',
    description: 'Review incoming team requests, approve project domains, and validate problem statements and literature surveys.'
  },
  {
    id: '7th Semester',
    badgeNum: '02',
    badgeBg: 'bg-slate-100 text-slate-600',
    glowBg: 'bg-blue-400/15',
    emoji: '💻',
    title: '7th Semester',
    subtitle: 'Tracking & Guidance',
    description: 'Monitor development progress, evaluate system architecture, and conduct mid-term technical reviews.'
  },
  {
    id: '8th Semester',
    badgeNum: '03',
    badgeBg: 'bg-slate-100 text-slate-600',
    glowBg: 'bg-[#FF5F38]/15',
    emoji: '🚀',
    title: '8th Semester',
    subtitle: 'Evaluation & Sign-off',
    description: 'Assess final performance metrics, grade viva presentations, and formally approve the project thesis.'
  }
];

const INTERNSHIP_SEMESTERS_CONFIG = [
  {
    key: '7th',
    badgeNum: '01',
    badgeBg: 'bg-[#FF5F38]/10 text-[#FF5F38]',
    glowBg: 'bg-yellow-400/20',
    emoji: '💼',
    title: '7th Semester',
    subtitle: 'Industry Internship & Offer Onboarding',
    description: 'Select to view students under your mentorship and review their uploaded 7th semester company details, offer letter, review progress, and final report.'
  },
  {
    key: '8th',
    badgeNum: '02',
    badgeBg: 'bg-slate-100 text-slate-600',
    glowBg: 'bg-[#FF5F38]/15',
    emoji: '🏢',
    title: '8th Semester',
    subtitle: 'Final Semester Internship & Report',
    description: 'Select to view students under your mentorship and review their uploaded 8th semester company details, offer letter, review milestones, and final project report.'
  }
];

export default function MentorPortal({ initialTab = 'dashboard' }) {
  const {
    data,
    respondToMentorRequest,
    addComprehensiveReviewDiaryEntry,
    updateProjectProgress,
    addMentorTaskToTeam,
    updateMentorTaskStatus,
    uploadTeamProjectDocument,
    updateMentorProfile,
    markNotificationRead,
    clearAllNotifications,
    approveStudentReviewLog,
    approveProjectProgressUpdate,
    rejectProjectProgressUpdate,
    replyStudentQuery,
    resolveStudentQuery
  } = useApp();

  const { user, logout } = useAuth();
  const formatMentorTeamId = (team, idx = 0) =>
    formatAssignedTeamId(team, { fallbackIndex: idx, allTeams: data.teams });

  // Safely hook into NotificationContext if available
  let notificationCtx = null;
  try {
    notificationCtx = useNotification();
  } catch (e) {
    // fallback if outside NotificationProvider
  }

  // Exact details entered while registering (Full Name, Email, Dept, Designation, Role - nothing extra)
  const profile = {
    fullName: user?.name || data.mentorProfile?.fullName || 'Faculty Mentor',
    email: user?.email || data.mentorProfile?.email || 'faculty.mentor@college.edu',
    department: user?.teacherProfile?.department || data.mentorProfile?.department || 'Computer Science & Engineering',
    designation: user?.teacherProfile?.designation || data.mentorProfile?.designation || 'Assistant Professor',
    role: user?.role === 'TEACHER' ? 'Faculty Mentor' : (user?.role || 'Faculty Mentor'),
    employeeId: user?.teacherProfile?.designation || data.mentorProfile?.employeeId || 'EMP-FACULTY',
  };

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab) return tab === "requests" ? "dashboard" : tab;
    }
    return initialTab || 'dashboard';
  });
  const [highlightedRequestId, setHighlightedRequestId] = useState(null);

  // Check URL parameters for active tab / invitation deep link
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      const reqId = params.get("requestId");
      if (tab) {
        setActiveTab(tab === "requests" ? "dashboard" : tab);
      }
      if (tab === "requests" || reqId) {
        if (reqId) setHighlightedRequestId(reqId);
        setNotifTab('requests');
        setShowNotificationDropdown(true);
      }
    }
  }, []);
  const [selectedSemester, setSelectedSemester] = useState(null);
  const [selectedTeamId, setSelectedTeamId] = useState(data.teams[0]?.id || '');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showTeamDiaryModal, setShowTeamDiaryModal] = useState(false);
  const [showTeamDocsModal, setShowTeamDocsModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  const closePreviewDoc = () => {
    setPreviewDoc((prev) => {
      if (prev?.blobUrl) {
        try {
          URL.revokeObjectURL(prev.blobUrl);
        } catch {
          // Ignore revoke error
        }
      }
      return null;
    });
  };

  const handleOpenDocPreview = async (doc) => {
    const fileName = doc.fileName || doc.title || 'document';
    const lowerName = fileName.toLowerCase();

    if (!doc.dataUrl && !doc.hasDataUrl) {
      if (doc.url && doc.url !== '#') {
        setPreviewDoc({
          fileName,
          title: doc.title,
          type: doc.type,
          size: doc.size || 'Uploaded',
          uploadedAt: doc.uploadedAt || doc.date || '—',
          blobUrl: doc.url,
          isPdf: lowerName.endsWith('.pdf'),
          isImage: /\.(png|jpe?g|gif|webp|svg)$/i.test(lowerName),
          textContent: null,
          loading: false,
        });
      } else {
        setPreviewDoc({
          fileName,
          title: doc.title,
          type: doc.type,
          size: doc.size || 'Uploaded',
          uploadedAt: doc.uploadedAt || doc.date || '—',
          error: `Only metadata was saved for "${fileName}" (${doc.size || 'uploaded'}). Files larger than 2 MB are stored as metadata only.`,
          loading: false,
        });
      }
      return;
    }

    setPreviewDoc({
      fileName,
      title: doc.title,
      type: doc.type,
      size: doc.size || 'Uploaded',
      uploadedAt: doc.uploadedAt || doc.date || '—',
      loading: true,
    });

    let dataUrl = doc.dataUrl;
    if (!dataUrl && doc.id && (currentTeam?.dbId || currentTeam?.id)) {
      try {
        const teamKey = currentTeam.dbId || currentTeam.id;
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
      setPreviewDoc({
        fileName,
        title: doc.title,
        type: doc.type,
        size: doc.size || 'Uploaded',
        uploadedAt: doc.uploadedAt || doc.date || '—',
        error: `Unable to load "${fileName}". Please try again.`,
        loading: false,
      });
      return;
    }

    const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/i);
    const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : '';
    const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
    const isImage = mimeType.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(lowerName);
    const isText = mimeType.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(lowerName);
    const blobUrl = dataUrlToBlobUrl(dataUrl);

    let textContent = null;
    if (isText) {
      try {
        const base64 = dataUrl.split(',')[1] || '';
        textContent = atob(base64);
      } catch {
        textContent = null;
      }
    }

    setPreviewDoc({
      fileName,
      title: doc.title,
      type: doc.type,
      size: doc.size || 'Uploaded',
      uploadedAt: doc.uploadedAt || doc.date || '—',
      blobUrl,
      dataUrl,
      mimeType,
      isPdf,
      isImage,
      textContent,
      loading: false,
    });
  };
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progressRemarks, setProgressRemarks] = useState('');
  const [evaluatingEntry, setEvaluatingEntry] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Internship Navigation & Live Student Data Sync State
  const [selectedInternshipSem, setSelectedInternshipSem] = useState(null);
  const [selectedInternshipStudentKey, setSelectedInternshipStudentKey] = useState(null);
  const [showInternshipDocsModal, setShowInternshipDocsModal] = useState(false);
  const [showInternshipProgressModal, setShowInternshipProgressModal] = useState(false);
  const [internshipStudentSearch, setInternshipStudentSearch] = useState('');
  const [internshipSyncTick, setInternshipSyncTick] = useState(0);
  const [apiMentorTeams, setApiMentorTeams] = useState([]);
  const [apiPendingRequests, setApiPendingRequests] = useState([]);
  const [mentorTeamsLoading, setMentorTeamsLoading] = useState(true);
  const [mentorActionStatus, setMentorActionStatus] = useState(null);
  const [respondingRequestId, setRespondingRequestId] = useState(null);
  const [previewingInternshipDoc, setPreviewingInternshipDoc] = useState(null);

  const openInternshipDocument = (fileMeta, docLabel, semData, studentName) => {
    if (!fileMeta) return;
    const blobUrl = dataUrlToBlobUrl(fileMeta.dataUrl);
    setPreviewingInternshipDoc({
      docLabel,
      fileMeta,
      blobUrl,
      studentName: semData?.studentName || studentName || 'Student',
      registerNo: semData?.registerNo || 'N/A',
      companyName: semData?.companyName || 'Not specified',
      roleTitle: semData?.roleTitle || 'Not specified',
      workMode: semData?.workMode || 'Onsite',
      startDate: semData?.startDate || '',
      endDate: semData?.endDate || '',
      industryMentor: semData?.industryMentor || '',
    });
  };

  const closeInternshipDocument = () => {
    setPreviewingInternshipDoc(null);
  };

  useEffect(() => {
    const url = previewingInternshipDoc?.blobUrl;
    const onEsc = e => {
      if (e.key === 'Escape' && previewingInternshipDoc) {
        setPreviewingInternshipDoc(null);
      }
    };
    if (previewingInternshipDoc) {
      document.addEventListener('keydown', onEsc);
    }
    return () => {
      document.removeEventListener('keydown', onEsc);
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewingInternshipDoc]);

  const fetchMentorApiTeams = React.useCallback(async (silent = false) => {
    if (!silent) setMentorTeamsLoading(true);
    try {
      const res = await fetch('/api/mentor/teams', { cache: 'no-store' });
      if (!res.ok) return;
      const payload = await res.json();
      if (payload && Array.isArray(payload.assignedTeams)) {
        setApiMentorTeams(payload.assignedTeams);
      }
      if (payload && Array.isArray(payload.pendingRequests)) {
        setApiPendingRequests(payload.pendingRequests);
      }
    } catch {
      // keep existing fallback
    } finally {
      setMentorTeamsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id || !["TEACHER", "HOD"].includes(user?.role)) {
      setMentorTeamsLoading(false);
      return;
    }
    let lastSync = Date.now();
    fetchMentorApiTeams(false);
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      lastSync = Date.now();
      fetchMentorApiTeams(true);
    }, 30000);
    const onFocusOrVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSync < 2000) return;
      lastSync = now;
      fetchMentorApiTeams(true);
    };
    const onStorageSync = (e) => {
      if (e.key === 'nexus_academic_data_v9') {
        const now = Date.now();
        if (now - lastSync < 2000) return;
        lastSync = now;
        fetchMentorApiTeams(true);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocusOrVis);
      window.addEventListener('storage', onStorageSync);
      document.addEventListener('visibilitychange', onFocusOrVis);
    }
    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocusOrVis);
        window.removeEventListener('storage', onStorageSync);
        document.removeEventListener('visibilitychange', onFocusOrVis);
      }
    };
  }, [fetchMentorApiTeams, user?.id, user?.role, user?.email]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncInternships = () => setInternshipSyncTick(t => t + 1);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncInternships();
    };
    window.addEventListener('storage', syncInternships);
    window.addEventListener('nexus-internship-updated', syncInternships);
    window.addEventListener('focus', syncInternships);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('storage', syncInternships);
      window.removeEventListener('nexus-internship-updated', syncInternships);
      window.removeEventListener('focus', syncInternships);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Top Corner Small Window Dropdowns
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [showAllNotifAlerts, setShowAllNotifAlerts] = useState(false);
  const [showAllNotifRequests, setShowAllNotifRequests] = useState(false);
  const [notifTab, setNotifTab] = useState('requests'); // 'requests' | 'alerts'
  const profileDropdownRef = useRef(null);
  const notificationDropdownRef = useRef(null);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target)) {
        setShowNotificationDropdown(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setShowProfileDropdown(false);
        setShowNotificationDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Search & Filter
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [semesterFilter, setSemesterFilter] = useState('ALL');

  // Normalize API guide request records into MentorPortal team cards
  const mapApiGuideTeam = (item, statusLabel) => {
    const teamObj = item?.team || {};
    return {
      id: teamObj.id,
      dbId: teamObj.id,
      requestId: item.requestId,
      projectId: item.projectId,
      name: teamObj.teamName || teamObj.id,
      teamName: teamObj.teamName || teamObj.id,
      assignedTeamId: item.assignedTeamId,
      sequenceNumber: item.sequenceNumber,
      projectTitle: item.projectTitle || 'Academic Project Supervision',
      problemStatement: item.problemStatement || '',
      shortDescription: item.shortDescription || item.description || '',
      domain: item.domain || 'General Engineering',
      domainReason: item.domainReason || '',
      currentSemester: `${item.semester || 6}th Semester`,
      leaderEmail: teamObj.creatorEmail || '',
      creatorName: teamObj.creatorName || '',
      mentorName: profile.fullName,
      mentorEmail: profile.email,
      mentorStatus: statusLabel,
      status: statusLabel === 'Accepted' ? 'Approved' : 'Pending Approval',
      members: teamObj.members || [],
      progress: 30,
      currentStage: 'Planning & Architecture',
      researchPapers: Array.isArray(item.researchPapers) ? item.researchPapers : [],
      basePaper: item.basePaper || null,
      documents: Array.isArray(item.documents) ? item.documents : [],
      projectDiary: Array.isArray(item.projectDiary) ? item.projectDiary : [],
      isApi: true,
    };
  };

  const apiAssignedMapped = apiMentorTeams.map((item) => mapApiGuideTeam(item, 'Accepted'));
  const apiPendingMapped = apiPendingRequests.map((item) => mapApiGuideTeam(item, 'Pending'));

  const matchesCurrentMentor = (t) => {
    const mEmail = (t.mentorEmail || '').trim().toLowerCase();
    const mName = (t.mentorName || '').trim().toLowerCase();
    const pEmail = (profile.email || '').trim().toLowerCase();
    const pName = (profile.fullName || '').trim().toLowerCase();
    if (mEmail && pEmail && mEmail === pEmail) return true;
    if (mName && pName && mName === pName) return true;
    if (!user?.id && t.mentorId === 'MENTOR-01') return true;
    return false;
  };

  const apiAssignedKeys = new Set(
    apiAssignedMapped.flatMap((t) => [t.id, (t.teamName || '').toLowerCase()].filter(Boolean))
  );
  const apiPendingKeys = new Set(
    apiPendingMapped.flatMap((t) => [t.id, (t.teamName || '').toLowerCase()].filter(Boolean))
  );

  const isAuthenticatedMentor = Boolean(user?.id && ["TEACHER", "HOD"].includes(user?.role));

  // Selected Team Object & Pending Student Requests (PostgreSQL live when signed in, AppContext fallback in demo mode)
  const assignedTeams = [
    ...apiAssignedMapped,
    ...data.teams.filter(
      (t) =>
        (!isAuthenticatedMentor || !t.dbId) &&
        (t.mentorStatus === 'Accepted' || (!user?.id && t.mentorId === 'MENTOR-01')) &&
        matchesCurrentMentor(t) &&
        !apiAssignedKeys.has(t.id) &&
        !apiAssignedKeys.has((t.name || t.teamName || '').toLowerCase())
    ),
  ];

  const pendingRequests = [
    ...apiPendingMapped,
    ...data.teams.filter(
      (t) =>
        (!isAuthenticatedMentor || !t.dbId) &&
        t.mentorStatus === 'Pending' &&
        (matchesCurrentMentor(t) || (!user?.id && t.status === 'Pending Approval')) &&
        !apiPendingKeys.has(t.id) &&
        !apiPendingKeys.has((t.name || t.teamName || '').toLowerCase()) &&
        !apiAssignedKeys.has(t.id)
    ),
  ];

  const handleRespondMentorRequest = async (team, accept) => {
    if (!team) return;
    setMentorActionStatus(null);

    if (accept && assignedTeams.length >= MAX_MENTOR_TEAMS) {
      const capMsg = `Maximum capacity reached: You already guide ${assignedTeams.length}/${MAX_MENTOR_TEAMS} teams. Each mentor can have at most ${MAX_MENTOR_TEAMS} teams.`;
      setMentorActionStatus({ type: 'error', message: capMsg });
      if (notificationCtx?.showToast) notificationCtx.showToast(capMsg, 'error');
      return;
    }

    const reqKey = team.requestId || team.dbId || team.id;
    if ((team.isApi && team.requestId) || (isAuthenticatedMentor && (team.requestId || team.dbId || team.id))) {
      setRespondingRequestId(reqKey);
      try {
        const res = await fetch('/api/mentor/teams', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId: team.requestId || undefined,
            teamId: team.dbId || team.id || undefined,
            action: accept ? 'ACCEPT' : 'REJECT',
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errMsg = payload.error || 'Failed to update supervision request.';
          setMentorActionStatus({ type: 'error', message: errMsg });
          if (notificationCtx?.showToast) notificationCtx.showToast(errMsg, 'error');
          return;
        }
        respondToMentorRequest(team.id, accept);
        await fetchMentorApiTeams(true);
        const okMsg =
          payload.message ||
          `Request for team ${formatMentorTeamId(team)} ${accept ? 'accepted' : 'rejected'}.`;
        setMentorActionStatus({ type: accept ? 'success' : 'info', message: okMsg });
        if (notificationCtx?.showToast) notificationCtx.showToast(okMsg, accept ? 'success' : 'info');
      } catch {
        setMentorActionStatus({ type: 'error', message: 'Network error responding to supervision request.' });
      } finally {
        setRespondingRequestId(null);
      }
      return;
    }

    const res = respondToMentorRequest(team.id, accept);
    if (res && res.success === false) {
      setMentorActionStatus({ type: 'error', message: res.error });
      if (notificationCtx?.showToast) notificationCtx.showToast(res.error, 'error');
      return;
    }
    const msg = `Request for team ${formatMentorTeamId(team)} ${accept ? 'accepted' : 'rejected'}.`;
    setMentorActionStatus({ type: accept ? 'success' : 'info', message: msg });
    if (notificationCtx?.showToast) notificationCtx.showToast(msg, accept ? 'success' : 'info');
  };

  // Collect all individual mentored students (from DB /api/mentor/teams + AppContext mentees + local student portal uploads)
  const mentorInternshipStudents = useMemo(() => {
    const studentMap = new Map();

    const addStudentRecord = ({ name, email, regNo, phone }) => {
      const normalizedEmail = (email || '').trim().toLowerCase();
      const dedupeKey = normalizedEmail || `name_${(name || 'student').trim().toLowerCase()}`;
      if (!dedupeKey) return;

      const resolvedEmail = normalizedEmail || `${(name || 'student').toLowerCase().replace(/[^a-z0-9]/g, '')}@gcu.edu.in`;
      const store = loadStudentInternshipStore(resolvedEmail, name || 'Student', regNo || '', phone || '');

      if (!studentMap.has(dedupeKey)) {
        studentMap.set(dedupeKey, {
          key: dedupeKey,
          name: name || store['7th']?.studentName || store['8th']?.studentName || 'Student',
          email: resolvedEmail,
          regNo: regNo || store['7th']?.registerNo || store['8th']?.registerNo || 'N/A',
          phone: phone || store['7th']?.mobileNumber || store['8th']?.mobileNumber || '',
          store,
        });
      }
    };

    // 1. Individual students under this mentor from DB (/api/mentor/teams)
    (apiMentorTeams || []).forEach(item => {
      const teamObj = item?.team || {};
      (teamObj.members || []).forEach(m => {
        addStudentRecord({
          name: m.name || 'Student',
          email: m.email || '',
          regNo: m.rollNumber || m.regNo || 'N/A',
          phone: m.phoneNumber || m.phone || '',
        });
      });
    });

    // 2. Individual students mentored in AppContext (only when unauthenticated / demo fallback)
    if (!user?.id) {
      assignedTeams.forEach(entry => {
        (entry.members || []).forEach(m => {
          addStudentRecord({
            name: m.name || 'Student',
            email: m.email || '',
            regNo: m.regNo || m.rollNumber || 'N/A',
            phone: m.phoneNumber || m.phone || '',
          });
        });
      });
    }

    return Array.from(studentMap.values());
  }, [apiMentorTeams, assignedTeams, user?.id, internshipSyncTick]);

  // Student Doubts & Queries directed to Mentor
  const mentorQueries = (data.studentQueries || []).filter(
    q => q.targetRole === 'MENTOR' || !q.targetRole
  );
  const pendingMentorQueries = mentorQueries.filter(q => q.status === 'PENDING');

  const [queryReplyTexts, setQueryReplyTexts] = useState({});
  const [queryStatusFilter, setQueryStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'ANSWERED'
  const [querySearchTerm, setQuerySearchTerm] = useState('');
  const [selectedMentorDoubtModal, setSelectedMentorDoubtModal] = useState(null);

  const handleSendMentorReply = (queryId) => {
    const text = queryReplyTexts[queryId];
    if (!text || !text.trim()) return;

    replyStudentQuery(queryId, {
      responderName: profile.fullName || user?.name || 'Faculty Mentor',
      responderRole: 'Faculty Mentor',
      message: text.trim(),
    });

    setQueryReplyTexts(prev => ({ ...prev, [queryId]: '' }));
    if (notificationCtx?.showToast) {
      notificationCtx.showToast('Reply dispatched to student successfully!', 'success');
    }
  };

  const filteredMentorQueries = mentorQueries.filter(q => {
    const matchesFilter =
      queryStatusFilter === 'ALL'
        ? true
        : queryStatusFilter === 'PENDING'
          ? q.status === 'PENDING'
          : q.status === 'ANSWERED' || q.status === 'RESOLVED';

    const s = querySearchTerm.toLowerCase();
    const matchesSearch =
      !s ||
      (q.studentName || '').toLowerCase().includes(s) ||
      (q.teamName || '').toLowerCase().includes(s) ||
      (q.subject || '').toLowerCase().includes(s) ||
      (q.message || '').toLowerCase().includes(s);

    return matchesFilter && matchesSearch;
  });

  // Combine notifications from API and local AppContext
  const apiNotifications = notificationCtx?.notifications || [];
  const localNotifications = (data.notifications || []).map(n => ({
    id: n.id,
    title: n.text?.split(':')[0] || 'Portal Update',
    message: n.text || '',
    time: n.time || 'Recently',
    read: n.read || false,
    isApi: false
  }));

  const allAlerts = [
    ...apiNotifications.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      time: new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: n.read,
      isApi: true
    })),
    ...localNotifications
  ];

  const unreadAlertsCount = allAlerts.filter(a => !a.read).length;
  const totalNotificationBadge = pendingRequests.length + unreadAlertsCount;

  const handleMarkSingleRead = (id, isApi) => {
    if (isApi && notificationCtx?.markAsRead) {
      notificationCtx.markAsRead(id);
    } else if (markNotificationRead) {
      markNotificationRead(id);
    }
  };

  const handleMarkAllRead = () => {
    if (notificationCtx?.markAllAsRead) {
      notificationCtx.markAllAsRead();
    }
    if (clearAllNotifications) {
      clearAllNotifications();
    }
  };

  // Filtered Teams based on selected semester, search query, and stage
  const filteredTeams = assignedTeams.filter(t => {
    const matchesSemester = !selectedSemester || selectedSemester === 'All' || t.currentSemester === selectedSemester;
    const matchesSearch =
      t.name.toLowerCase().includes(teamSearchQuery.toLowerCase()) ||
      (t.projectTitle || '').toLowerCase().includes(teamSearchQuery.toLowerCase()) ||
      t.members.some(m => m.name.toLowerCase().includes(teamSearchQuery.toLowerCase()) || (m.regNo || '').toLowerCase().includes(teamSearchQuery.toLowerCase()));
    const matchesStage = stageFilter === 'All' || t.currentStage === stageFilter;
    return matchesSemester && matchesSearch && matchesStage;
  });

  const currentTeam = filteredTeams.find(t => t.id === selectedTeamId) || filteredTeams[0] || assignedTeams[0] || data.teams[0];

  // Real-time 5-Step 6th Semester Progress Calculation
  const getTeamSetupSteps = (team) => {
    if (!team) return [];
    return [
      { id: 1, title: 'Create Team', isDone: !!team.name, detail: team.id ? `${formatMentorTeamId(team)}` : 'Not created' },
      { id: 2, title: 'Add Members', isDone: (team.members || []).length >= 2, detail: `${(team.members || []).length} Member(s)` },
      { id: 3, title: 'Select Mentor', isDone: !!team.mentorId || team.mentorStatus === 'Accepted', detail: team.mentorName || 'Pending Selection' },
      { id: 4, title: 'Domain & Topic', isDone: !!team.domain && !!team.projectTitle, detail: team.domain ? `${team.domain}` : 'Not Defined' },
      { id: 5, title: '5 Research Papers', isDone: (team.researchPapers || []).length >= 5, detail: `${(team.researchPapers || []).length}/5 Uploaded` }
    ];
  };

  const getTeamProgressPercentage = (team) => {
    const steps = getTeamSetupSteps(team);
    if (!steps.length) return 0;
    const completed = steps.filter(s => s.isDone).length;
    return Math.round((completed / steps.length) * 100);
  };

  // Approval Form State (Teacher evaluates & approves student submissions)
  const [approvalForm, setApprovalForm] = useState({
    mentorObservations: 'Verified by mentor. Project logs match the work demonstrated.',
    mentorFeedback: 'Student review submitted log is accepted and recorded in the official project diary.',
    improvementsSuggested: '',
    nextReviewDate: '',
    tasks: [{ task: '', student: '', deadline: '' }]
  });

  const openEvaluationModal = (entry) => {
    setEvaluatingEntry(entry);
    setApprovalForm({
      mentorObservations: entry.mentorObservations || 'Verified by mentor. Project logs match the work demonstrated.',
      mentorFeedback: entry.mentorFeedback || 'Student review submitted log is accepted and recorded in the official project diary.',
      improvementsSuggested: entry.improvementsSuggested || '',
      nextReviewDate: entry.nextReviewDate || '',
      tasks: (entry.tasksGivenList && entry.tasksGivenList.length > 0)
        ? entry.tasksGivenList
        : [{ task: '', student: '', deadline: '' }]
    });
  };

  const getTeamDiaryList = (team) =>
    team?.isApi
      ? Array.isArray(team.projectDiary)
        ? team.projectDiary
        : []
      : (data.projectDiary || []).filter((d) => d.teamId === team?.id);

  const handleApproveWithFeedback = async (e) => {
    e.preventDefault();
    if (!evaluatingEntry) return;

    const mentorUpdate = {
      mentorObservations: approvalForm.mentorObservations,
      mentorFeedback: approvalForm.mentorFeedback,
      improvementsSuggested: approvalForm.improvementsSuggested,
      nextReviewDate: approvalForm.nextReviewDate,
      tasksGivenList: approvalForm.tasks.filter(t => t.task && t.task.trim() !== ''),
      mentorName: profile.fullName,
      status: 'Approved',
    };

    approveStudentReviewLog(evaluatingEntry.id, mentorUpdate);

    if (currentTeam?.dbId) {
      const nextDiary = getTeamDiaryList(currentTeam).map((entry) =>
        entry.id === evaluatingEntry.id ? { ...entry, ...mentorUpdate } : entry
      );
      try {
        await fetch(`/api/teams/${encodeURIComponent(currentTeam.dbId)}/project`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectDiary: nextDiary }),
        });
        await fetchMentorApiTeams();
      } catch (err) {
        console.warn('Unable to save mentor diary approval to server:', err);
      }
    }

    setEvaluatingEntry(null);
  };

  // Document Form State
  const [newDocForm, setNewDocForm] = useState({
    title: '',
    type: 'Progress Report',
    reviewId: 'General',
    size: '2.5 MB'
  });

  // Profile Form State
  const [profileForm, setProfileForm] = useState({ ...profile });

  const handleDocSubmit = async (e) => {
    e.preventDefault();
    if (!currentTeam || !newDocForm.title) return;
    const docEntry = {
      id: `DOC-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      title: newDocForm.title,
      type: newDocForm.type,
      reviewId: newDocForm.reviewId,
      size: newDocForm.size,
      url: '#',
    };
    uploadTeamProjectDocument(currentTeam.id, docEntry);
    if (currentTeam.dbId) {
      try {
        await fetch(`/api/teams/${encodeURIComponent(currentTeam.dbId)}/project`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ upsertProjectDocument: docEntry }),
        });
        await fetchMentorApiTeams(true);
      } catch (err) {
        console.warn('Unable to sync mentor document to server:', err);
      }
    }
    setNewDocForm({ title: '', type: 'Progress Report', reviewId: 'General', size: '2.5 MB' });
    setShowDocModal(false);
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    updateMentorProfile(profileForm);
    setEditingProfile(false);
  };

  const sidebarNavItems = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'teams', name: 'My Teams', icon: Users },
    { id: 'internships', name: 'Internships', icon: Briefcase },
    { id: 'queries', name: 'Student Doubts', icon: MessageSquareQuote },
    { id: 'profile', name: 'Profile', icon: User },
  ];

  return (
    <div className="student-portal-theme min-h-screen bg-[#FAF2EC] text-[#111827] font-sans selection:bg-[#FF5F38] selection:text-white flex">

      {/* ========================================================================= */}
      {/* LEFT SIDEBAR PANEL (Desktop)                                              */}
      {/* ========================================================================= */}
      <aside className="w-64 xl:w-72 bg-[#FAF2EC] border-r border-[#EADBD0] hidden md:flex flex-col sticky top-0 h-screen overflow-y-auto shrink-0 z-30">

        {/* Brand */}
        <div className="p-6 lg:p-7">
          <Link href="/mentor" className="flex flex-col gap-1">
            <span className="text-3xl lg:text-4xl font-black tracking-tight text-[#111827] leading-none">
              PROJECT<br />HUB<span className="text-[#FF5F38]">.</span>
            </span>
            <span className="text-xs sm:text-sm font-extrabold tracking-wider bg-[#FF5F38]/15 text-[#FF5F38] px-3.5 py-1.5 rounded-full mt-3 self-start">
              Mentor Portal
            </span>
          </Link>
        </div>

        {/* Sidebar Navigation Items */}
        <nav className="flex-1 px-4 space-y-2 mt-2 overflow-y-auto">
          {sidebarNavItems.map(item => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'teams') {
                    setSelectedSemester(null);
                  }
                  if (item.id === 'internships') {
                    setSelectedInternshipSem(null);
                    setSelectedInternshipStudentKey(null);
                    setInternshipStudentSearch('');
                  }
                  setActiveTab(item.id);
                  if (typeof window !== 'undefined') {
                    const url = new URL(window.location.href);
                    url.searchParams.set('tab', item.id);
                    window.history.pushState({}, '', url.toString());
                  }
                  setMobileSidebarOpen(false);
                }}
                className={`group w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-base lg:text-[1.05rem] font-bold border-2 transition-all cursor-pointer ${isSelected
                    ? 'bg-[#FF5F38] text-white border-black shadow-md shadow-[#FF5F38]/20'
                    : 'border-transparent text-slate-500 hover:bg-[#FF5F38] hover:text-white hover:border-black hover:shadow-md hover:shadow-[#FF5F38]/20 active:bg-[#FF5F38] active:text-white active:border-black'
                  }`}
              >
                <div className="flex items-center gap-3.5">
                  <Icon className={`w-5 h-5 shrink-0 transition-colors ${isSelected ? 'text-white' : 'text-slate-400 group-hover:text-white group-active:text-white'}`} />
                  <span className="whitespace-nowrap">{item.name}</span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-6 mt-auto">
          <div className="h-px bg-[#EADBD0] mb-4 w-full" />
          <button
            onClick={logout}
            className="flex items-center gap-3.5 px-4 py-3.5 w-full rounded-2xl text-base lg:text-[1.05rem] font-bold text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0 text-slate-400" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MOBILE SIDEBAR OVERLAY */}
      {mobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-[#FAF2EC] pt-20 px-6 overflow-y-auto w-full h-screen">
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute top-6 right-6 p-2 text-slate-700 rounded-lg bg-white shadow-sm"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="mb-6">
            <Link href="/mentor" onClick={() => setMobileSidebarOpen(false)} className="flex flex-col gap-1">
              <span className="text-3xl font-black tracking-tight text-[#111827] leading-none">
                PROJECT<br />HUB<span className="text-[#FF5F38]">.</span>
              </span>
              <span className="text-[10px] sm:text-xs font-extrabold tracking-wider bg-[#FF5F38]/15 text-[#FF5F38] px-3 py-1 rounded-full mt-3 self-start">
                Mentor Portal
              </span>
            </Link>
          </div>
          <nav className="flex flex-col gap-2">
            {sidebarNavItems.map(item => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'teams') {
                      setSelectedSemester(null);
                    }
                    if (item.id === 'internships') {
                      setSelectedInternshipSem(null);
                      setSelectedInternshipStudentKey(null);
                      setInternshipStudentSearch('');
                    }
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`group flex items-center justify-between px-4 py-4 rounded-3xl text-base font-bold border-2 transition-all ${isSelected
                      ? 'bg-[#FF5F38] text-white border-black shadow-md'
                      : 'border-transparent text-slate-600 bg-white shadow-sm hover:bg-[#FF5F38] hover:text-white hover:border-black hover:shadow-md active:bg-[#FF5F38] active:text-white active:border-black'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.name}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MAIN CONTENT AREA                                                         */}
      {/* ========================================================================= */}
      <div className="mentor-portal-content flex-1 flex flex-col min-h-screen overflow-x-hidden">

        {/* Top Header Bar for Mobile & Search */}
        <header className="sticky top-0 z-40 bg-[#FAF2EC]/95 backdrop-blur-md py-4 px-6 md:px-10 border-b border-[#EADBD0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 text-slate-700 bg-white border border-[#EADBD0] rounded-xl shadow-xs"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-[#111827]">
                {sidebarNavItems.find(i => i.id === activeTab)?.name || 'Dashboard'}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                Academic Project Supervision & Diary System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">


            {/* Top Corner Notification Icon & Dropdown Window */}
            <div className="relative" ref={notificationDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  const willOpen = !showNotificationDropdown;
                  setShowNotificationDropdown(willOpen);
                  setShowProfileDropdown(false);
                  if (willOpen && isAuthenticatedMentor) {
                    fetchMentorApiTeams(true);
                  }
                }}
                className={`relative p-2 sm:p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-center ${showNotificationDropdown
                    ? 'bg-[#FF5F38] text-white border-[#FF5F38] shadow-md shadow-[#FF5F38]/25'
                    : 'bg-white hover:bg-white/90 border-[#EADBD0] text-slate-700 hover:text-[#FF5F38] shadow-xs'
                  }`}
                title="Notifications & Student Requests"
                aria-label="Notifications"
              >
                <Bell className={`w-4 h-4 ${showNotificationDropdown ? 'text-white' : 'text-[#111827]'}`} />
                {totalNotificationBadge > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#FF5F38] text-white text-[10px] font-black flex items-center justify-center shadow-xs border-2 border-[#FAF2EC] animate-pulse">
                    {totalNotificationBadge > 9 ? '9+' : totalNotificationBadge}
                  </span>
                )}
              </button>

              {/* Notification Small Window */}
              {showNotificationDropdown && (
                <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-[#EADBD0] rounded-3xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  {/* Header */}
                  <div className="p-4 bg-[#FAF2EC] border-b border-[#EADBD0] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-[#0A1628] text-[#FF5F38] flex items-center justify-center">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-[#111827]">Notifications & Requests</h4>
                        <p className="text-[10px] text-slate-500 font-medium">Student supervision & alerts</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {unreadAlertsCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[10px] font-bold text-[#FF5F38] hover:underline px-2 py-1 cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      <button
                        onClick={() => setShowNotificationDropdown(false)}
                        className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex p-1.5 bg-[#FAF2EC]/60 border-b border-[#EADBD0] gap-1">
                    <button
                      type="button"
                      onClick={() => setNotifTab('requests')}
                      className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${notifTab === 'requests'
                          ? 'bg-white text-[#111827] shadow-xs border border-[#EADBD0]'
                          : 'text-slate-500 hover:text-[#111827]'
                        }`}
                    >
                      <span>Student Requests</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${pendingRequests.length > 0 ? 'bg-[#FF5F38] text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {pendingRequests.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab('alerts')}
                      className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${notifTab === 'alerts'
                          ? 'bg-white text-[#111827] shadow-xs border border-[#EADBD0]'
                          : 'text-slate-500 hover:text-[#111827]'
                        }`}
                    >
                      <span>All Alerts</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${unreadAlertsCount > 0 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {allAlerts.length}
                      </span>
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="max-h-[360px] overflow-y-auto p-3 space-y-2.5">
                    {notifTab === 'requests' ? (
                      pendingRequests.length === 0 ? (
                        <div className="py-8 text-center text-slate-400">
                          <Users className="w-8 h-8 mx-auto mb-2 opacity-30 text-slate-400" />
                          <p className="text-xs font-semibold text-slate-600">No pending student requests</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">When students send supervision requests, they will appear here.</p>
                        </div>
                      ) : (
                        (showAllNotifRequests ? pendingRequests : pendingRequests.slice(0, 3)).map(team => (
                          <div
                            key={team.requestId || team.id}
                            className={`p-3.5 rounded-2xl border transition space-y-2.5 ${highlightedRequestId && highlightedRequestId === team.requestId
                                ? 'bg-orange-50/70 border-[#FF5F38] ring-2 ring-[#FF5F38]/25'
                                : 'bg-[#FAF2EC]/70 border-amber-200 hover:border-amber-300'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[9px] font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                  {formatMentorTeamId(team)}
                                </span>
                                <h5 className="text-xs font-black text-[#111827] mt-1 font-mono">{formatMentorTeamId(team)}</h5>
                                <p className="text-[11px] text-slate-600 font-medium line-clamp-1">
                                  {team.projectTitle || team.domain || 'Academic Project Supervision'}
                                </p>
                              </div>
                              <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                                Pending
                              </span>
                            </div>

                            <div className="text-[10px] text-slate-500 space-y-1">
                              <span className="font-semibold text-slate-600 block">Team Members:</span>
                              <div className="flex flex-wrap gap-1">
                                {team.members?.map((m, mIdx) => (
                                  <span key={mIdx} className="bg-white border border-[#EADBD0] px-2 py-0.5 rounded text-[10px] font-medium flex items-center gap-1">
                                    <span>{m.name}</span>
                                    <span className="text-[#FF5F38] font-mono font-bold flex items-center gap-0.5">
                                      <Phone className="w-2.5 h-2.5 text-[#FF5F38]" />
                                      {m.phoneNumber || m.phone || "+91 97410 65839"}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[#EADBD0]/60 flex items-center gap-2">
                              <button
                                type="button"
                                disabled={Boolean(respondingRequestId && respondingRequestId === (team.requestId || team.dbId || team.id))}
                                onClick={() => handleRespondMentorRequest(team, true)}
                                className="flex-1 py-1.5 px-3 rounded-xl bg-[#0B2E26] hover:bg-[#071f1a] disabled:opacity-60 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-xs cursor-pointer transition"
                              >
                                <Check className="w-3.5 h-3.5" /> {respondingRequestId && respondingRequestId === (team.requestId || team.dbId || team.id) ? 'Saving...' : 'Accept'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(respondingRequestId && respondingRequestId === (team.requestId || team.dbId || team.id))}
                                onClick={() => handleRespondMentorRequest(team, false)}
                                className="py-1.5 px-3 rounded-xl bg-white hover:bg-rose-50 disabled:opacity-60 text-rose-600 border border-rose-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </div>
                          </div>
                        ))
                      )
                    ) : (
                      allAlerts.length === 0 ? (
                        <div className="py-8 text-center text-slate-400">
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-30 text-slate-400" />
                          <p className="text-xs font-semibold text-slate-600">No alerts right now</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">Diary submissions, document uploads, and updates will show up here.</p>
                        </div>
                      ) : (
                        (showAllNotifAlerts ? allAlerts : allAlerts.slice(0, 3)).map(alert => (
                          <div
                            key={alert.id}
                            onClick={() => handleMarkSingleRead(alert.id, alert.isApi)}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer ${alert.read
                                ? 'bg-white border-[#EADBD0]/60 opacity-70 hover:opacity-100'
                                : 'bg-[#FF5F38]/5 border-[#FF5F38]/20 shadow-xs'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <div
                                  className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#FF5F38]"
                                  style={{ opacity: alert.read ? 0 : 1 }}
                                />
                                <div className="min-w-0">
                                  <h5 className="text-xs font-bold text-[#111827] leading-snug">{alert.title}</h5>
                                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{alert.message}</p>
                                </div>
                              </div>
                              <span className="text-[9px] font-mono text-slate-400 shrink-0">{alert.time}</span>
                            </div>
                          </div>
                        ))
                      )
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-3 bg-[#FAF2EC]/50 border-t border-[#EADBD0] flex items-center justify-between text-xs">
                    <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#FF5F38] animate-pulse"></span>
                      <span>
                        {notifTab === 'requests'
                          ? `${pendingRequests.length} pending request${pendingRequests.length === 1 ? '' : 's'}`
                          : `Showing ${showAllNotifAlerts ? allAlerts.length : Math.min(3, allAlerts.length)} of ${allAlerts.length}`}
                      </span>
                    </span>
                    {notifTab === 'requests' && pendingRequests.length > 3 ? (
                      <button
                        type="button"
                        onClick={() => setShowAllNotifRequests(prev => !prev)}
                        className="text-xs font-extrabold text-[#FF5F38] hover:text-[#E54D26] cursor-pointer hover:underline"
                      >
                        {showAllNotifRequests ? 'Show recent 3' : `View all (${pendingRequests.length})`}
                      </button>
                    ) : notifTab === 'alerts' && allAlerts.length > 3 ? (
                      <button
                        type="button"
                        onClick={() => setShowAllNotifAlerts(prev => !prev)}
                        className="text-xs font-extrabold text-[#FF5F38] hover:text-[#E54D26] cursor-pointer hover:underline"
                      >
                        {showAllNotifAlerts ? 'Show recent 3' : `View all (${allAlerts.length})`}
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">Live updates</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-[#EADBD0] mx-1" />

            {/* Top Corner Profile Icon & Simple Dropdown */}
            <div className="relative" ref={profileDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setShowProfileDropdown(prev => !prev);
                  setShowNotificationDropdown(false);
                }}
                className="w-10 h-10 rounded-full overflow-hidden border border-[#EADBD0] hover:ring-2 hover:ring-[#FF5F38]/30 transition-all cursor-pointer flex items-center justify-center bg-white shadow-xs"
                title="Profile Options"
                aria-label="Faculty Profile"
              >
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt={profile.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-[#0A1628] text-white flex items-center justify-center font-black text-xs">
                    {profile.fullName.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'M'}
                  </div>
                )}
              </button>

              {/* Simple Profile Dropdown: View Full Profile & Logout */}
              {showProfileDropdown && (
                <div className="absolute right-0 top-12 w-48 bg-white border border-[#EADBD0] rounded-2xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('profile');
                      if (typeof window !== 'undefined') {
                        const url = new URL(window.location.href);
                        url.searchParams.set('tab', 'profile');
                        window.history.pushState({}, '', url.toString());
                      }
                      setShowProfileDropdown(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#111827] hover:bg-[#FAF2EC] hover:text-[#FF5F38] transition cursor-pointer text-left"
                  >
                    <User className="w-4 h-4 text-[#FF5F38]" />
                    <span>View Full Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileDropdown(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 w-full min-w-0 p-5 sm:p-8 lg:p-10 space-y-6">

          {/* 1. DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">

              {/* Top Welcome Banner (Matches Student Portal) */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#FFDAC5] to-[#FFECD9] border border-[#FF5F38]/40 rounded-3xl p-8 sm:p-10 lg:p-12 shadow-md">
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="space-y-4 max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]"></span>
                      <span className="text-[#FF5F38] text-xs sm:text-sm font-black uppercase tracking-wider">Mentor Portal</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111827] tracking-tight leading-[1.12]">
                      Welcome back,<br />
                      <span className="text-[#FF5F38]">{(user?.name || profile.fullName || 'Mentor').split(' ')[0]}!</span>
                    </h1>
                    <p className="text-slate-600 font-medium text-base sm:text-lg leading-relaxed max-w-xl">
                      "Guiding engineering teams to achieve excellence. Keep inspiring!"
                    </p>
                  </div>

                  <div className="hidden md:flex flex-shrink-0 relative">
                    <div className="absolute inset-0 bg-[#FF5F38]/10 blur-3xl rounded-full" />
                    <span className="text-[128px] lg:text-[148px] filter drop-shadow-xl relative z-10 animate-[bounce_3s_infinite]">🧑‍🏫</span>
                  </div>
                </div>
                {/* Decorative background elements */}
                <div className="absolute top-0 right-0 -mt-10 -mr-10 text-[180px] text-[#FF5F38]/5 transform rotate-12 blur-sm pointer-events-none">🧑‍🏫</div>
                <div className="absolute bottom-10 left-1/2 w-4 h-4 rounded-full bg-[#FF5F38]/40" />
                <div className="absolute top-10 right-1/4 w-3 h-3 rounded-full bg-[#FF5F38]/60" />
              </div>

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-[#EADBD0] shadow-sm flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-semibold mb-1">Assigned Student Teams (Max {MAX_MENTOR_TEAMS})</div>
                    <div className="text-2xl font-black text-[#111827] font-mono">
                      {assignedTeams.length} <span className="text-sm font-semibold text-slate-400">/ {MAX_MENTOR_TEAMS}</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-[#EADBD0] shadow-sm flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-semibold mb-1">Total Mentees</div>
                    <div className="text-2xl font-black text-[#111827] font-mono">
                      {assignedTeams.reduce((acc, t) => acc + (t.members?.length || 0), 0)}
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNotifTab('requests');
                    setShowNotificationDropdown(true);
                  }}
                  className="bg-white p-5 rounded-3xl border border-[#EADBD0] hover:border-[#FF5F38]/50 shadow-sm flex items-center justify-between text-left cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-xs text-slate-500 font-semibold mb-1">Pending Mentor Invites</div>
                    <div className="text-2xl font-black text-[#111827] font-mono">{pendingRequests.length}</div>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                </button>
              </div>

              {mentorActionStatus && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 border ${mentorActionStatus.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : mentorActionStatus.type === 'error'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                >
                  <span>{mentorActionStatus.message}</span>
                  <button
                    type="button"
                    onClick={() => setMentorActionStatus(null)}
                    className="p-1 rounded hover:bg-black/5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Recent Activity & Quick Reminders Section */}
              <div className="bg-white p-6 rounded-3xl border border-[#EADBD0] shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADBD0] pb-4">
                  <div>
                    <h2 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-[#FF5F38]" /> Recent Activity & Reminders
                    </h2>
                    <p className="text-xs text-slate-500">
                      Stay updated with the latest submissions and upcoming mentor duties.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Activity Timeline */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Clock className="w-4 h-4" /> Latest Project Updates
                    </h3>
                    <div className="space-y-3 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-[#EADBD0] before:to-transparent">
                      {[1, 2, 3].map((_, idx) => (
                        <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-5 h-5 rounded-full border border-white bg-[#FAF2EC] text-[#FF5F38] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                          <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-3 rounded-2xl bg-[#FAF2EC]/50 border border-[#EADBD0] hover:border-[#FF5F38]/30 transition-colors shadow-sm">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-bold text-[#FF5F38]">Team #0{idx + 1}</span>
                              <span className="text-[9px] text-slate-400 font-mono">2 hrs ago</span>
                            </div>
                            <p className="text-xs text-slate-700 font-medium">Uploaded Draft SRS Document for review.</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Quick Reminders / Upcoming */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> Upcoming Deadlines
                    </h3>
                    <div className="space-y-3">
                      <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex gap-3 items-start shadow-sm">
                        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-amber-900">Mid-Term Presentation Evaluation</h4>
                          <p className="text-[10px] text-amber-700 mt-1">Due in 3 days. Ensure all teams have submitted their presentation decks.</p>
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 flex gap-3 items-start shadow-sm">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-blue-900">Review Synopsis (Team 04)</h4>
                          <p className="text-[10px] text-blue-700 mt-1">Pending review. Student is waiting for mentor feedback.</p>
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex gap-3 items-start shadow-sm">
                        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                          <Target className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-emerald-900">Finalize Problem Statements</h4>
                          <p className="text-[10px] text-emerald-700 mt-1">Due next week for 6th Semester batches.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* 2A. MY TEAMS TAB - OVERVIEW (ONLY THE 3 SEMESTER CARDS) */}
          {activeTab === 'teams' && !selectedSemester && (
            <div className="space-y-6">

              {/* Header Title & Subtitle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
                <div>
                  <h2 className="text-2xl font-black text-[#111827]">Academic Project Semesters</h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Select a semester below to view assigned project teams, mentees, and supervisory records.
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white border border-[#EADBD0] text-slate-700 shadow-xs flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-[#FF5F38]" />
                    <span>Total {assignedTeams.length} / {MAX_MENTOR_TEAMS} Assigned Teams</span>
                  </span>
                </div>
              </div>

              {/* Semester Cards Grid (ONLY the 3 cards here) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                {SEMESTERS_CONFIG.map(sem => {
                  const semTeams = assignedTeams.filter(t => t.currentSemester === sem.id);
                  const totalStudents = semTeams.reduce((acc, t) => acc + (t.members?.length || 0), 0);

                  return (
                    <div
                      key={sem.id}
                      onClick={() => {
                        setSelectedSemester(sem.id);
                        setSelectedTeamId(null);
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
                        <span>{semTeams.length} {semTeams.length === 1 ? 'Team' : 'Teams'} ({totalStudents} Students)</span>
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

                      {/* Bottom Button / Indicator */}
                      <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                        <span>Click to view {sem.title} teams</span>
                        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF5F38]/10 text-[#FF5F38] group-hover:bg-[#FF5F38] group-hover:text-white transition-all shadow-xs">
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2B. DETAILED TEAMS & STUDENTS VIEW FOR THE SELECTED SEMESTER */}
          {activeTab === 'teams' && selectedSemester && (
            <div className="space-y-6">

              {/* Header Navigation Bar with Back Button on Top and Semester Details Below */}
              <div className="p-5 sm:p-6 bg-white rounded-3xl border border-[#EADBD0] shadow-sm space-y-4">
                <div>
                  <button
                    onClick={() => setSelectedSemester(null)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-[#111827] text-xs font-extrabold transition-all cursor-pointer group shadow-xs border border-[#EADBD0]"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
                    <span>Back to Semesters</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-3 border-t border-[#EADBD0]/60">
                  <div className="w-10 h-10 rounded-2xl bg-[#0A1628] text-[#FF5F38] flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                    {selectedSemester.replace(' Semester', '')}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-[#111827]">
                      {selectedSemester} Assigned Teams & Students
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {filteredTeams.length} {filteredTeams.length === 1 ? 'team' : 'teams'} assigned • {filteredTeams.reduce((sum, t) => sum + (t.members?.length || 0), 0)} student mentees
                    </p>
                  </div>
                </div>
              </div>

              {/* Teams List / Detail View */}
              <div className="w-full">
                {selectedTeamId && currentTeam ? (
                  <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EADBD0] shadow-sm space-y-6 animate-in fade-in zoom-in-95 duration-200">
                    {/* Top Row: Back Button + Semester & Status Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedTeamId(null)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-[#111827] text-xs font-extrabold transition-all cursor-pointer group shadow-xs border border-[#EADBD0]"
                      >
                        <ChevronLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
                        <span>Back to Teams</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs px-3 py-1 rounded-full whitespace-nowrap">
                          {currentTeam.currentSemester || selectedSemester}
                        </span>
                        {getTeamDiaryList(currentTeam).some(d => d.status === 'Pending') && (
                          <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs px-3 py-1 rounded-full font-bold whitespace-nowrap">
                            ⏳ Pending Diary Evaluation
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Header Row: Team ID & Leader + Clean Single-Line Action Buttons */}
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#EADBD0] pb-5">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-xl sm:text-2xl font-black text-[#111827] font-mono tracking-tight">
                            {formatMentorTeamId(currentTeam)}
                          </h2>
                          {currentTeam.name && (
                            <span className="text-xs font-bold text-slate-500 bg-[#FAF2EC] border border-[#EADBD0] px-2.5 py-0.5 rounded-lg whitespace-nowrap">
                              {currentTeam.name}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                          Team Leader:{' '}
                          <span className="font-bold text-[#111827]">
                            {currentTeam.members.find(m => m.role === 'Team Leader')?.name || currentTeam.members[0]?.name}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowProgressModal(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1628] hover:bg-[#152338] text-white text-xs font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                        >
                          <TrendingUp className="w-4 h-4 text-[#FF5F38] shrink-0" />
                          <span>Progress</span>
                          <span className="bg-[#FF5F38] text-white text-[11px] font-mono px-2 py-0.5 rounded-full font-bold">
                            {getTeamProgressPercentage(currentTeam)}%
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTeamDocsModal(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B2E26] hover:bg-[#071f1a] text-white text-xs font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-4 h-4 shrink-0" />
                          <span>Documents</span>
                          {(currentTeam.documents || []).length > 0 && (
                            <span className="bg-white/20 text-white text-[11px] font-mono px-2 py-0.5 rounded-full font-bold">
                              {(currentTeam.documents || []).length}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTeamDiaryModal(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-4 h-4 shrink-0" />
                          <span>Project Diary</span>
                          {getTeamDiaryList(currentTeam).length > 0 && (
                            <span className="bg-white/20 text-white text-[11px] font-mono px-2 py-0.5 rounded-full font-bold">
                              {getTeamDiaryList(currentTeam).length}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Replicated Student Final View */}
                    <div className="space-y-4 pt-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                          <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Team & Mentor</h3>
                          <p className="text-sm font-semibold text-[#111827] mb-1 font-mono"><span className="text-slate-500 font-sans font-medium">Team ID:</span> {formatMentorTeamId(currentTeam)}</p>

                          <p className="text-sm font-semibold text-[#111827] mt-3 pt-3 border-t border-[#EADBD0]"><span className="text-slate-500 font-medium">Mentor:</span> {currentTeam.mentorName || "Pending Setup"}</p>
                        </div>
                        <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                          <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Domain & Topic</h3>
                          <p className="text-sm font-semibold text-[#111827] mb-1"><span className="text-slate-500 font-medium">Domain:</span> {currentTeam.domain || "Not Selected"}</p>
                          <p className="text-sm font-semibold text-[#111827] mt-2 leading-relaxed"><span className="text-slate-500 font-medium">Topic:</span> {currentTeam.projectTitle || "Not Selected"}</p>
                        </div>
                      </div>
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                        <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Members ({currentTeam.members?.length || 0})</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {currentTeam.members?.map((m, idx) => (
                            <div key={idx} className="bg-white border border-[#EADBD0] p-3 rounded-xl shadow-2xs space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-black text-slate-800">{m.name}</span>
                                {m.role && <span className="text-[10px] font-bold text-[#FF5F38] bg-[#FAF2EC] px-1.5 py-0.5 rounded">{m.role}</span>}
                              </div>
                              <div className="text-[11px] font-mono text-slate-600 flex items-center gap-1">
                                <span className="font-semibold">{m.regNo || m.rollNumber || "Student"}</span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-700 font-bold flex items-center gap-1.5 pt-1 border-t border-slate-100">
                                <Phone className="w-3 h-3 text-[#FF5F38]" />
                                <span>{m.phoneNumber || m.phone || "+91 97410 65839"}</span>
                              </div>
                              {m.email && (
                                <div className="text-[10px] text-slate-500 flex items-center gap-1 truncate font-mono">
                                  <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{m.email}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                        <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Literature Survey ({(currentTeam.researchPapers || []).length} Papers)</h3>
                        {(currentTeam.researchPapers && currentTeam.researchPapers.length > 0) ? (
                          <div className="overflow-x-auto bg-white rounded-xl border border-[#EADBD0] p-1">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="border-b border-[#EADBD0] text-slate-500 bg-slate-50/50">
                                  <th className="py-2 px-3">No.</th>
                                  <th className="py-2 px-3">Paper Title</th>
                                  <th className="py-2 px-3">Author(s)</th>
                                  <th className="py-2 px-3">Publication / Journal</th>
                                  <th className="py-2 px-3">Year</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {currentTeam.researchPapers.map((paper, idx) => (
                                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="py-2.5 px-3 font-bold text-[#FF5F38]">{idx + 1}</td>
                                    <td className="py-2.5 px-3 font-bold text-slate-800">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span>{paper.title}</span>
                                        {((currentTeam.basePaper?.id && paper.id === currentTeam.basePaper.id) ||
                                          (currentTeam.basePaper?.title && paper.title === currentTeam.basePaper.title)) && (
                                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 font-bold text-[10px] rounded-full">
                                              Base Paper
                                            </span>
                                          )}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-600">{paper.authors}</td>
                                    <td className="py-2.5 px-3 text-slate-500">{paper.publication}</td>
                                    <td className="py-2.5 px-3 font-mono font-medium text-slate-500">{paper.year}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="text-center py-4 bg-white rounded-xl border border-[#EADBD0] text-slate-400 text-xs font-medium">
                            No papers uploaded yet
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1">
                      {selectedSemester} Teams ({filteredTeams.length})
                    </h3>

                    {filteredTeams.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-[#EADBD0] text-center space-y-2">
                        <Users className="w-8 h-8 mx-auto text-slate-300" />
                        <div className="text-xs font-bold text-slate-600">No teams assigned for {selectedSemester}</div>
                        <p className="text-[10px] text-slate-400">Clear search query or select another semester</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {filteredTeams.map((t, tIdx) => (
                          <button
                            key={t.id}
                            onClick={() => setSelectedTeamId(t.id)}
                            className="text-left p-5 rounded-3xl bg-white border border-[#EADBD0] hover:border-[#FF5F38] hover:shadow-md transition-all cursor-pointer group flex flex-col h-full"
                          >
                            <div className="font-black text-[#111827] mb-auto group-hover:text-[#FF5F38] transition-colors font-mono">{formatMentorTeamId(t, tIdx)}</div>
                            <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-3 border-t border-[#EADBD0] pt-3">
                              <User className="w-3 h-3 text-slate-400" />
                              <span className="truncate">Leader: {t.members.find(m => m.role === 'Team Leader')?.name || t.members[0]?.name}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}










          {/* 7. STUDENT DOUBTS & QUERIES TAB */}
          {activeTab === 'queries' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EADBD0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center shrink-0">
                    <MessageSquareQuote className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-[#111827]">Student Doubts & Mentor Guidance</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
                      Real-time interactive helpdesk. Answer student questions, address blockers, and provide guidance with direct replies reflecting in student portals.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="bg-[#FAF2EC] px-4 py-2.5 rounded-2xl border border-[#EADBD0] text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Doubts</div>
                    <div className="text-lg font-black text-[#111827]">{mentorQueries.length}</div>
                  </div>
                  <div className="bg-amber-50 px-4 py-2.5 rounded-2xl border border-amber-200 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Pending</div>
                    <div className="text-lg font-black text-amber-700">{pendingMentorQueries.length}</div>
                  </div>
                  <div className="bg-emerald-50 px-4 py-2.5 rounded-2xl border border-emerald-200 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Answered</div>
                    <div className="text-lg font-black text-emerald-700">
                      {mentorQueries.filter(q => q.status === 'ANSWERED' || q.status === 'RESOLVED').length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#EADBD0] shadow-xs">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={querySearchTerm}
                    onChange={(e) => setQuerySearchTerm(e.target.value)}
                    placeholder="Search by student name, roll no, team, or query text..."
                    className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-[#FAF2EC] border border-[#EADBD0] focus:border-[#FF5F38] focus:bg-white focus:outline-hidden font-medium text-[#111827]"
                  />
                  {querySearchTerm && (
                    <button
                      onClick={() => setQuerySearchTerm('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-auto bg-white p-1 rounded-2xl border border-[#EADBD0]">
                  {['ALL', 'PENDING', 'ANSWERED'].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setQueryStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${queryStatusFilter === st
                          ? 'bg-[#FF5F38] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#111827]'
                        }`}
                    >
                      {st === 'ALL'
                        ? `All (${mentorQueries.length})`
                        : st === 'PENDING'
                          ? `Pending (${pendingMentorQueries.length})`
                          : `Answered (${mentorQueries.filter(q => q.status === 'ANSWERED' || q.status === 'RESOLVED').length})`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Doubts Table */}
              {filteredMentorQueries.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-[#EADBD0] text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-[#FAF2EC] text-slate-400 flex items-center justify-center mx-auto">
                    <MessageSquareQuote className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#111827]">No Student Doubts Found</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {querySearchTerm || queryStatusFilter !== 'ALL'
                      ? 'No doubts match your search filter criteria. Try clearing filters.'
                      : 'Students from your assigned project teams haven’t submitted any doubts to mentors yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-[#EADBD0] bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-[#111827] border-collapse">
                      <thead>
                        <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-bold uppercase tracking-wider text-[#334E68] select-none">
                          <th className="py-3.5 px-4 whitespace-nowrap">STUDENT &amp; TEAM</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">QUERY &amp; TOPIC</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">SUBMITTED ON</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">STATUS</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADBD0]/60">
                        {filteredMentorQueries.map((q) => {
                          const isPending = q.status === 'PENDING';
                          return (
                            <tr key={q.id} className="hover:bg-slate-50/70 transition">
                              {/* Student & Team */}
                              <td className="py-4 px-4 align-top whitespace-nowrap">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-xl bg-[#0A1628] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                                    {q.studentName ? q.studentName.charAt(0).toUpperCase() : 'S'}
                                  </div>
                                  <div>
                                    <div className="font-extrabold text-[#111827] text-xs flex items-center gap-2">
                                      <span>{q.studentName}</span>
                                      {q.studentRegNo && (
                                        <span className="text-[9px] font-mono font-bold bg-[#FAF2EC] text-[#FF5F38] px-1.5 py-0.5 rounded border border-[#EADBD0]">
                                          {q.studentRegNo}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#FF5F38] font-bold mt-0.5">
                                      <span>{q.teamName || 'Assigned Team'}</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                                      {q.studentPhone ? (
                                        <span>📞 {q.studentPhone}</span>
                                      ) : (
                                        <span>{q.studentEmail}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Query & Topic */}
                              <td className="py-4 px-4 align-top max-w-sm">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="font-extrabold text-[#111827] text-xs truncate">
                                    {q.subject || 'Project Guidance'}
                                  </span>
                                  {q.category && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-semibold border border-slate-200 shrink-0">
                                      {q.category}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                                  {q.message}
                                </p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  {q.replies && q.replies.length > 0 ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      <MessageSquareQuote className="w-3 h-3 text-emerald-600" />
                                      {q.replies.length} {q.replies.length === 1 ? 'Response' : 'Responses'}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                      Awaiting Response
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Submitted On */}
                              <td className="py-4 px-4 align-top whitespace-nowrap">
                                <div className="font-mono text-xs text-[#111827] font-semibold">
                                  {new Date(q.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {new Date(q.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </td>

                              {/* Status */}
                              <td className="py-4 px-4 align-top whitespace-nowrap">
                                {isPending ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold font-mono bg-amber-50 text-amber-700 border border-amber-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                    Pending Reply
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Answered
                                  </span>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedMentorDoubtModal(q.id)}
                                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF5F38] hover:bg-[#E54D26] text-white shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <MessageSquareQuote className="w-3.5 h-3.5" />
                                    <span>View &amp; Reply</span>
                                  </button>
                                  {isPending && (
                                    <button
                                      type="button"
                                      onClick={() => resolveStudentQuery(q.id)}
                                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#FAF2EC] hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-[#EADBD0] transition cursor-pointer"
                                      title="Mark Resolved"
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
              )}

              {/* Mentor Doubt View & Reply Modal */}
              {selectedMentorDoubtModal && (() => {
                const selectedQuery = (data.studentQueries || []).find(q => q.id === selectedMentorDoubtModal);
                if (!selectedQuery) return null;
                const isPending = selectedQuery.status === 'PENDING';
                const replyText = queryReplyTexts[selectedQuery.id] || '';

                return (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
                    <div className="bg-white rounded-3xl border border-[#EADBD0] shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                      {/* Modal Header */}
                      <div className="p-5 border-b border-[#EADBD0] bg-[#FAF2EC] flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-[#0A1628] text-white flex items-center justify-center font-bold text-sm">
                            <MessageSquareQuote className="w-5 h-5 text-[#FF5F38]" />
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-[#111827]">Faculty Mentor Guidance Thread</h3>
                            <p className="text-[11px] text-slate-500 font-mono">Doubt ID: {selectedQuery.id}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedMentorDoubtModal(null)}
                          className="w-8 h-8 rounded-xl bg-white border border-[#EADBD0] text-slate-400 hover:text-[#111827] flex items-center justify-center font-bold text-sm transition cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      {/* Modal Content Scrollable */}
                      <div className="p-6 overflow-y-auto space-y-5 text-xs">
                        {/* Student & Team Banner */}
                        <div className="p-4 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-[#0A1628] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                              {selectedQuery.studentName?.charAt(0) || 'S'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-sm text-[#111827]">{selectedQuery.studentName}</span>
                                {selectedQuery.studentRegNo && (
                                  <span className="text-[10px] font-mono font-bold bg-white text-slate-600 px-2 py-0.5 rounded border border-[#EADBD0]">
                                    {selectedQuery.studentRegNo}
                                  </span>
                                )}
                                {selectedQuery.teamName && (
                                  <span className="text-[10px] font-bold bg-[#FF5F38]/10 text-[#FF5F38] px-2 py-0.5 rounded-full border border-[#FF5F38]/20">
                                    {selectedQuery.teamName}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono mt-1 flex items-center gap-3 flex-wrap">
                                <span>✉ {selectedQuery.studentEmail}</span>
                                {selectedQuery.studentPhone && <span>📞 {selectedQuery.studentPhone}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-start sm:self-center">
                            {isPending ? (
                              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold font-mono bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                Pending Reply
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold font-mono bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Answered
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Doubt Subject & Message */}
                        <div className="space-y-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Query Subject: <span className="text-[#111827] font-black normal-case text-xs">{selectedQuery.subject}</span>
                          </div>
                          <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-slate-800 leading-relaxed text-xs">
                            {selectedQuery.message}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono text-right">
                            Submitted: {new Date(selectedQuery.createdAt).toLocaleString()}
                          </div>
                        </div>

                        {/* Responses Thread */}
                        <div className="space-y-2 pt-2 border-t border-[#EADBD0]">
                          <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                            Discussion &amp; Guidance History ({selectedQuery.replies?.length || 0})
                          </h4>
                          {selectedQuery.replies && selectedQuery.replies.length > 0 ? (
                            <div className="space-y-2.5">
                              {selectedQuery.replies.map((rep, idx) => (
                                <div key={idx} className="p-3.5 bg-orange-50/50 rounded-2xl border border-orange-200/60 space-y-1">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-extrabold text-[#111827] flex items-center gap-1.5">
                                      <CornerDownRight className="w-3.5 h-3.5 text-[#FF5F38]" />
                                      {rep.responderName}
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#FF5F38] text-white">
                                        {rep.responderRole || 'Mentor'}
                                      </span>
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {new Date(rep.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-700 leading-relaxed pl-5">{rep.message}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic py-1">No guidance responses posted yet.</p>
                          )}
                        </div>

                        {/* Send Reply Section */}
                        <div className="pt-2 border-t border-[#EADBD0] space-y-2.5">
                          <label className="text-xs font-extrabold text-[#111827] flex items-center gap-1.5">
                            <Send className="w-3.5 h-3.5 text-[#FF5F38]" /> Faculty Mentor Guidance / Response:
                          </label>
                          <textarea
                            rows={3}
                            placeholder="Type advice, review meeting times, or directions for the project team..."
                            value={replyText}
                            onChange={(e) => setQueryReplyTexts(prev => ({ ...prev, [selectedQuery.id]: e.target.value }))}
                            className="w-full bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl p-3 text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#FF5F38]"
                          />
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div className="p-4 border-t border-[#EADBD0] bg-white flex items-center justify-between gap-3">
                        <div>
                          {isPending ? (
                            <button
                              type="button"
                              onClick={() => resolveStudentQuery(selectedQuery.id)}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Answered &amp; Resolved
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedMentorDoubtModal(null)}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                          >
                            Close
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendMentorReply(selectedQuery.id)}
                            disabled={!replyText.trim()}
                            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${replyText.trim()
                                ? 'bg-[#FF5F38] hover:bg-[#E54D26] text-white shadow-md shadow-[#FF5F38]/20'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                          >
                            <Send className="w-3.5 h-3.5" /> Send Reply to Student
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 8. MENTOR PROFILE TAB (Centered Layout) */}
          {activeTab === 'profile' && (
            <div className="w-full max-w-[1440px] mx-auto space-y-6 animate-fadeIn font-sans">

              {/* Centered Profile Header Card */}
              <div className="bg-white border border-[#EADBD0] rounded-3xl p-8 sm:p-10 shadow-sm relative text-center overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[#FFDAC5]/50 to-transparent pointer-events-none" />

                {/* Top-Right Edit Button */}
                <div className="absolute top-6 right-6 z-20">
                  {!editingProfile ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileForm({ ...profile });
                        setEditingProfile(true);
                      }}
                      className="px-4 py-2 bg-white hover:bg-slate-50 text-[#0B2E26] font-bold text-xs sm:text-sm rounded-xl border border-[#EADBD0] shadow-sm hover:shadow-md transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#FF5F38]" />
                      <span>Edit Profile</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingProfile(false)}
                        className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleProfileSave}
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
                  <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden ring-4 ring-[#FF5F38]/20 bg-[#0A1628] flex items-center justify-center mx-auto text-white">
                    {profile.photo ? (
                      <img
                        src={profile.photo}
                        alt={profile.fullName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#0A1628] text-white flex flex-col items-center justify-center font-black text-3xl">
                        {profile.fullName.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'M'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Center Name */}
                <h1 className="text-2xl sm:text-3xl font-black text-[#111827] mt-5 relative z-10 tracking-tight">
                  {profile.fullName}
                </h1>

                {/* Center Email */}
                <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 mt-1 relative z-10 font-mono">
                  <Mail className="w-4 h-4 text-[#FF5F38]" />
                  <span>{profile.email}</span>
                </div>

                {/* Center Badges */}
                <div className="flex flex-wrap items-center justify-center gap-2 mt-4 relative z-10">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Faculty Mentor</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    <span>ID: {profile.employeeId || 'EMP-8042'}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{profile.department}</span>
                  </span>
                </div>
              </div>

              {/* Details Form / View */}
              <form onSubmit={handleProfileSave} className="space-y-6">
                <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
                    <div className="w-8 h-8 rounded-xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-[#111827]">Faculty Institutional Credentials</h2>
                      <p className="text-xs text-slate-500">Official academic appointment and supervision department details</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                      <input
                        type="text"
                        disabled={!editingProfile}
                        className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Faculty / Employee ID</label>
                      <input
                        type="text"
                        disabled
                        className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-600 cursor-not-allowed"
                        value={profileForm.employeeId || 'EMP-8042'}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Faculty Email Address</label>
                      <input
                        type="email"
                        disabled={!editingProfile}
                        className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed font-mono"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
                      <input
                        type="text"
                        disabled={!editingProfile}
                        className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                        value={profileForm.phone || '+91 98450 12345'}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Department</label>
                      <input
                        type="text"
                        disabled={!editingProfile}
                        className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                        value={profileForm.department}
                        onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">Designation</label>
                      <input
                        type="text"
                        disabled={!editingProfile}
                        className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                        value={profileForm.designation}
                        onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Supervision & Research Expertise */}
                <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-[#111827]">Areas of Research &amp; Mentorship Expertise</h2>
                      <p className="text-xs text-slate-500">Domain specializations for capstone project allocation and guidance</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Specialization Keywords / Research Domains</label>
                    <input
                      type="text"
                      disabled={!editingProfile}
                      className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                      value={profileForm.areaOfExpertise || 'Artificial Intelligence, Deep Learning, Computer Vision, Cloud Systems'}
                      onChange={(e) => setProfileForm({ ...profileForm, areaOfExpertise: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                    <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">Active Supervised Teams</span>
                      <span className="font-mono font-black text-sm text-[#FF5F38]">{assignedTeams.length} Teams</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">Supervisory Cohort</span>
                      <span className="font-bold text-xs text-[#0B2E26]">6th, 7th &amp; 8th Semesters</span>
                    </div>
                  </div>
                </div>

                {editingProfile && (
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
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
          )}

          {/* 3. INTERNSHIPS TAB (7th & 8th Sem Cards -> Mentored Students -> Full Uploaded Student Details) */}
          {activeTab === 'internships' && (() => {
            const semKey = selectedInternshipSem;
            const searchLower = internshipStudentSearch.trim().toLowerCase();

            const hasSemUpload = (semData) => Boolean(
              semData &&
              (semData.detailsSaved ||
                (semData.companyName && semData.companyName.trim()) ||
                semData.offerLetter ||
                semData.finalReportSubmitted ||
                semData.finalReportFile)
            );

            const sortedSemStudents = [...mentorInternshipStudents].sort((a, b) => {
              const aHas = semKey && hasSemUpload(a.store?.[semKey]) ? 1 : 0;
              const bHas = semKey && hasSemUpload(b.store?.[semKey]) ? 1 : 0;
              if (bHas !== aHas) return bHas - aHas;
              return (a.name || '').localeCompare(b.name || '');
            });

            const filteredSemStudents = sortedSemStudents.filter(s => {
              if (!searchLower) return true;
              const d = semKey ? s.store?.[semKey] : null;
              return (
                (s.name || '').toLowerCase().includes(searchLower) ||
                (d?.studentName || '').toLowerCase().includes(searchLower) ||
                (s.regNo || '').toLowerCase().includes(searchLower) ||
                (d?.registerNo || '').toLowerCase().includes(searchLower) ||
                (d?.companyName || '').toLowerCase().includes(searchLower) ||
                (d?.roleTitle || '').toLowerCase().includes(searchLower) ||
                (s.email || '').toLowerCase().includes(searchLower)
              );
            });

            const selectedStudent = semKey && selectedInternshipStudentKey
              ? mentorInternshipStudents.find(s => s.key === selectedInternshipStudentKey) || null
              : null;
            const selectedSemData = selectedStudent && semKey ? selectedStudent.store?.[semKey] : null;

            const getStudentProgress = (d) => {
              if (!d) return { percent: 0, steps: [] };
              const step1Done = Boolean((d.studentName || '').trim() && (d.companyName || '').trim() && d.offerLetter);
              const step2Done = Boolean(d.review1Completed);
              const step3Done = Boolean(d.review2Completed);
              const step4Done = Boolean(d.finalReportSubmitted);
              const steps = [
                { id: 1, title: 'Company & Offer', isDone: step1Done },
                { id: 2, title: 'Review 1 (CIA)', isDone: step2Done },
                { id: 3, title: 'Review 2 (ESE)', isDone: step3Done },
                { id: 4, title: 'Final Report', isDone: step4Done },
              ];
              const doneCount = steps.filter(st => st.isDone).length;
              return { percent: Math.round((doneCount / steps.length) * 100), steps };
            };

            const getStatusBadge = (d) => {
              if (d?.finalReportVerified) {
                return { text: '✓ Verified Report', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
              }
              if (d?.finalReportSubmitted) {
                return { text: '✓ Final Report Submitted', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
              }
              if (d?.offerLetter) {
                return { text: '✓ Offer Letter Uploaded', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
              }
              if (d?.detailsSaved || (d?.companyName && d.companyName.trim())) {
                return { text: 'Details Saved', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
              }
              return { text: 'Pending Upload', cls: 'bg-[#FAF2EC] text-slate-500 border-[#EADBD0]' };
            };

            // LEVEL 1: 7th & 8th SEMESTER CARDS OVERVIEW (Similar to My Teams Overview)
            if (!semKey) {
              return (
                <div className="space-y-6 font-serif">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
                    <div>
                      <h2 className="text-2xl font-black text-[#111827]">Academic Internship Semesters</h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Select a semester below to view students under your mentorship and inspect their uploaded internship details.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-white border border-[#EADBD0] text-slate-700 shadow-xs flex items-center gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-[#FF5F38]" />
                        <span>
                          {mentorTeamsLoading && mentorInternshipStudents.length === 0
                            ? 'Loading students...'
                            : `Total ${mentorInternshipStudents.length} Mentored Students`}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {INTERNSHIP_SEMESTERS_CONFIG.map(sem => {
                      const uploadedCount = mentorInternshipStudents.filter(st =>
                        hasSemUpload(st.store?.[sem.key])
                      ).length;

                      return (
                        <div
                          key={sem.key}
                          onClick={() => {
                            setSelectedInternshipSem(sem.key);
                            setSelectedInternshipStudentKey(null);
                            setInternshipStudentSearch('');
                          }}
                          className="bg-white rounded-3xl p-7 flex flex-col relative overflow-hidden transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl hover:-translate-y-1.5 group"
                        >
                          {/* Number Badge Top Left */}
                          <div className={`absolute top-6 left-6 px-3 py-1 font-black text-sm rounded-lg ${sem.badgeBg}`}>
                            {sem.badgeNum}
                          </div>

                          {/* Student Count Badge Top Right */}
                          <div className="absolute top-6 right-6 flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF2EC] text-slate-700 border border-[#EADBD0]">
                            <User className="w-3.5 h-3.5 text-[#FF5F38]" />
                            <span>
                              {mentorTeamsLoading && mentorInternshipStudents.length === 0
                                ? 'Loading...'
                                : `${mentorInternshipStudents.length} Students${uploadedCount > 0 ? ` • ${uploadedCount} Uploaded` : ''}`}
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

                          {/* Bottom Button / Indicator */}
                          <div className="mt-6 pt-4 border-t border-[#EADBD0]/60 flex items-center justify-between text-xs font-bold text-slate-600 group-hover:text-[#FF5F38] transition-colors">
                            <span>Click to view {sem.title} students</span>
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

            // LEVEL 2 & LEVEL 3: MENTORED STUDENTS LIST OR SELECTED STUDENT FULL INTERNSHIP DETAILS
            const uploadedForSemCount = mentorInternshipStudents.filter(st =>
              hasSemUpload(st.store?.[semKey])
            ).length;

            return (
              <div className="space-y-6 font-serif">
                {/* Header Navigation Bar (Matches My Teams Semester Header) */}
                <div className="p-5 sm:p-6 bg-white rounded-3xl border border-[#EADBD0] shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInternshipSem(null);
                        setSelectedInternshipStudentKey(null);
                        setInternshipStudentSearch('');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-[#111827] text-xs font-extrabold transition-all cursor-pointer group shadow-xs border border-[#EADBD0]"
                    >
                      <ChevronLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
                      <span>Back to Internship Semesters</span>
                    </button>

                    {!selectedStudent && (
                      <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={internshipStudentSearch}
                          onChange={e => setInternshipStudentSearch(e.target.value)}
                          placeholder="Search student, USN, or company..."
                          className="w-full pl-9 pr-4 py-2 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pt-3 border-t border-[#EADBD0]/60">
                    <div className="w-10 h-10 rounded-2xl bg-[#0A1628] text-[#FF5F38] flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                      {semKey}
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#111827]">
                        {semKey} Semester Internship Students
                      </h2>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {mentorInternshipStudents.length} mentored student{mentorInternshipStudents.length === 1 ? '' : 's'} • {uploadedForSemCount} uploaded internship record{uploadedForSemCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* LEVEL 3: SELECTED STUDENT INTERNSHIP DETAILS VIEW (Matches Selected Team View in My Teams) */}
                {selectedStudent && selectedSemData ? (() => {
                  const progressInfo = getStudentProgress(selectedSemData);
                  const statusBadge = getStatusBadge(selectedSemData);
                  const displayName = selectedSemData.studentName || selectedStudent.name;
                  const displayRegNo = selectedSemData.registerNo || selectedStudent.regNo || 'N/A';
                  const displayPhone = selectedSemData.mobileNumber || selectedStudent.phone || '';
                  const bothReviewsDone = Boolean(selectedSemData.review1Completed && selectedSemData.review2Completed);
                  const r1Total = selectedSemData.review1Total;
                  const r2Total = selectedSemData.review2Total;
                  const compositeTotal = r1Total !== null || r2Total !== null ? (r1Total || 0) + (r2Total || 0) : null;
                  const submittedInternshipDocs = getSubmittedInternshipDocuments(selectedSemData);

                  return (
                    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-[#EADBD0] shadow-sm space-y-6 animate-in fade-in zoom-in-95 duration-200">
                      {/* Top Row: Back Button + Semester & Status Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedInternshipStudentKey(null);
                            setShowInternshipDocsModal(false);
                            setShowInternshipProgressModal(false);
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FAF2EC] hover:bg-[#FF5F38] hover:text-white text-[#111827] text-xs font-extrabold transition-all cursor-pointer group shadow-xs border border-[#EADBD0]"
                        >
                          <ChevronLeft className="w-4 h-4 text-[#FF5F38] group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
                          <span>Back to {semKey} Sem Students</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#FAF2EC] text-[#111827] border border-[#EADBD0] font-bold text-xs px-3 py-1 rounded-full whitespace-nowrap">
                            {semKey} Semester Internship
                          </span>
                          <span className={`font-bold text-xs px-3 py-1 rounded-full border whitespace-nowrap ${statusBadge.cls}`}>
                            {statusBadge.text}
                          </span>
                        </div>
                      </div>

                      {/* Header Row: Student Name & USN + Document Quick Buttons */}
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#EADBD0] pb-5">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                              {displayName}
                            </h2>
                            <span className="text-xs font-bold text-[#FF5F38] bg-[#FF5F38]/10 border border-[#FF5F38]/20 px-2.5 py-0.5 rounded-lg whitespace-nowrap">
                              {displayRegNo}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-[#FF5F38]" />
                              <span>{selectedStudent.email}</span>
                            </span>
                            {displayPhone && (
                              <a
                                href={`tel:${displayPhone}`}
                                className="inline-flex items-center gap-1.5 text-[#111827] hover:text-[#FF5F38] transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5 text-[#FF5F38]" />
                                <span>{displayPhone}</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setShowInternshipProgressModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A1628] hover:bg-[#152338] text-white text-xs font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                          >
                            <TrendingUp className="w-4 h-4 text-[#FF5F38] shrink-0" />
                            <span>Progress</span>
                            <span className="bg-[#FF5F38] text-white text-[11px] font-mono px-2 py-0.5 rounded-full font-bold">
                              {progressInfo.percent}%
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowInternshipDocsModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B2E26] hover:bg-[#071f1a] text-white text-xs font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
                          >
                            <FileText className="w-4 h-4 shrink-0" />
                            <span>View Documents</span>
                            {submittedInternshipDocs.length > 0 && (
                              <span className="bg-white/20 text-white text-[11px] font-mono px-2 py-0.5 rounded-full font-bold">
                                {submittedInternshipDocs.length}
                              </span>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* 4-Step Student Internship Progress Tracker */}
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-[#FF5F38]" />
                            <h3 className="text-xs font-black uppercase tracking-wider text-[#FF5F38]">
                              {semKey} Semester Internship Progress ({progressInfo.percent}%)
                            </h3>
                          </div>
                          {compositeTotal !== null && (
                            <span className="px-3 py-1 rounded-full bg-white border border-[#EADBD0] text-xs font-black text-[#0B2E26]">
                              Score: {compositeTotal} / 250
                            </span>
                          )}
                        </div>

                        <div className="w-full bg-white h-2.5 rounded-full overflow-hidden border border-[#EADBD0]">
                          <div
                            className="bg-gradient-to-r from-[#FF5F38] to-amber-500 h-full transition-all duration-500 rounded-full"
                            style={{ width: `${progressInfo.percent}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                          {progressInfo.steps.map(st => (
                            <div
                              key={st.id}
                              className={`p-3 rounded-xl border ${st.isDone
                                  ? 'bg-white border-[#FF5F38]/40 text-[#111827] font-bold shadow-2xs'
                                  : 'bg-white/60 border-[#EADBD0] text-slate-400'
                                }`}
                            >
                              <div className="text-[10px] uppercase tracking-wider opacity-75">Step {st.id}</div>
                              <div className="text-xs font-extrabold mt-0.5 truncate">{st.title}</div>
                              <div className={`text-[11px] mt-1 ${st.isDone ? 'text-emerald-700' : 'text-slate-400'}`}>
                                {st.isDone ? '✓ Completed' : '⏳ Pending'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Two-Column Details: Student Info & Uploaded Company Registration */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] space-y-2.5">
                          <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">
                            Student Information
                          </h3>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Full Name: </span>
                            {displayName}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">USN / Register No: </span>
                            {displayRegNo}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Mobile Number: </span>
                            {displayPhone || 'Not provided by student'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Email: </span>
                            {selectedStudent.email}
                          </p>
                          <p className="text-sm font-semibold text-[#111827] pt-2 border-t border-[#EADBD0]">
                            <span className="text-slate-500 font-medium">Internship Track: </span>
                            {semKey} Semester (Individual)
                          </p>
                        </div>

                        <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] space-y-2.5">
                          <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">
                            Uploaded Internship &amp; Company Details
                          </h3>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Company Name: </span>
                            {selectedSemData.companyName?.trim() || 'Not uploaded yet'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Role / Domain: </span>
                            {selectedSemData.roleTitle?.trim() || 'Not specified'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Internship Mode: </span>
                            {selectedSemData.workMode || 'Onsite'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Industry Mentor: </span>
                            {selectedSemData.industryMentor?.trim() || 'Not specified'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827] pt-2 border-t border-[#EADBD0]">
                            <span className="text-slate-500 font-medium">Duration: </span>
                            {selectedSemData.startDate || selectedSemData.endDate
                              ? `${selectedSemData.startDate || 'N/A'} to ${selectedSemData.endDate || 'N/A'}`
                              : 'Dates not specified'}
                          </p>
                        </div>
                      </div>

                      {/* Step 1 Uploaded Official Offer Letter */}
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <h3 className="text-xs font-bold text-[#FF5F38] uppercase tracking-wider">
                            Official Offer Letter
                          </h3>
                          {selectedSemData.detailsSaved && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✓ Student Saved Onboarding Details
                            </span>
                          )}
                        </div>

                        {selectedSemData.offerLetter ? (
                          <div className="bg-white border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FileCheck2 className="w-4 h-4" />
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-[#111827]">
                                Offer Letter
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Uploaded</span>
                            </span>
                          </div>
                        ) : (
                          <div className="bg-white border border-[#EADBD0] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                            <span className="text-xs sm:text-sm font-bold text-slate-500">Offer Letter</span>
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Pending
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Step 2 & Step 3: Mandatory Reviews (Review 1 CIA & Review 2 ESE) */}
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-xs font-bold text-[#FF5F38] uppercase tracking-wider">
                            Review Evaluations (2 Reviews — 250 Marks)
                          </h3>
                          <span className="text-xs font-bold text-slate-600">
                            {(selectedSemData.review1Completed ? 1 : 0) + (selectedSemData.review2Completed ? 1 : 0)} / 2 Completed
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Review 1 Card */}
                          <div className="bg-white border border-[#EADBD0] rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EADBD0]/70">
                              <div>
                                <div className="text-sm font-black text-[#111827]">Review 1 (CIA)</div>
                                <div className="text-[11px] text-slate-500">
                                  {selectedSemData.review1Completed
                                    ? `Completed on ${selectedSemData.review1CompletedAt || 'Recorded'}`
                                    : 'Evaluation status: Pending'}
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${selectedSemData.review1Completed
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                              >
                                {selectedSemData.review1Total !== null
                                  ? `${selectedSemData.review1Total} / 125 M`
                                  : selectedSemData.review1Completed
                                    ? '✓ Completed'
                                    : 'Pending'}
                              </span>
                            </div>

                            <div className="space-y-1.5 text-xs">
                              {INTERNSHIP_REVIEW1_CRITERIA.map(c => (
                                <div key={c.key} className="flex items-center justify-between text-slate-600">
                                  <span className="truncate pr-2">{c.title}</span>
                                  <span className="font-bold text-[#111827] shrink-0">
                                    {selectedSemData.review1Total !== null
                                      ? `${selectedSemData.review1Scores?.[c.key] ?? 0}/${c.maxMarks}`
                                      : `Max ${c.maxMarks}M`}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="p-2.5 rounded-xl bg-[#FAF2EC]/80 border border-[#EADBD0] space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                                Submitted Documents
                              </div>
                              {[
                                { label: 'Interim Report', file: selectedSemData.review1InterimReportFile },
                                { label: 'PPT', file: selectedSemData.review1PptFile },
                              ].map(doc => (
                                <div key={doc.label} className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-bold text-[#111827]">{doc.label}</span>
                                  {doc.file ? (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                                      ✓ Uploaded
                                    </span>
                                  ) : (
                                    <span className="italic text-slate-400 font-medium">Pending</span>
                                  )}
                                </div>
                              ))}
                            </div>

                            {selectedSemData.review1MentorRemarks && (
                              <div className="p-2.5 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] text-xs text-slate-700">
                                <span className="font-bold text-[#111827]">Remarks: </span>
                                {selectedSemData.review1MentorRemarks}
                                {selectedSemData.review1EvaluatedBy && (
                                  <div className="text-[10px] text-slate-500 mt-1">
                                    Evaluated by {selectedSemData.review1EvaluatedBy}
                                    {selectedSemData.review1EvaluatedAt ? ` • ${selectedSemData.review1EvaluatedAt}` : ''}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Review 2 Card */}
                          <div className="bg-white border border-[#EADBD0] rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EADBD0]/70">
                              <div>
                                <div className="text-sm font-black text-[#111827]">Review 2 (ESE)</div>
                                <div className="text-[11px] text-slate-500">
                                  {selectedSemData.review2Completed
                                    ? `Completed on ${selectedSemData.review2CompletedAt || 'Recorded'}`
                                    : 'Evaluation status: Pending'}
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${selectedSemData.review2Completed
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                              >
                                {selectedSemData.review2Total !== null
                                  ? `${selectedSemData.review2Total} / 125 M`
                                  : selectedSemData.review2Completed
                                    ? '✓ Completed'
                                    : 'Pending'}
                              </span>
                            </div>

                            <div className="space-y-1.5 text-xs">
                              {INTERNSHIP_REVIEW2_CRITERIA.map(c => (
                                <div key={c.key} className="flex items-center justify-between text-slate-600">
                                  <span className="truncate pr-2">{c.title}</span>
                                  <span className="font-bold text-[#111827] shrink-0">
                                    {selectedSemData.review2Total !== null
                                      ? `${selectedSemData.review2Scores?.[c.key] ?? 0}/${c.maxMarks}`
                                      : `Max ${c.maxMarks}M`}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="p-2.5 rounded-xl bg-[#FAF2EC]/80 border border-[#EADBD0] space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                                Submitted Documents
                              </div>
                              {[
                                { label: 'Company Evaluation Sheet', file: selectedSemData.review2EvalSheetFile },
                                { label: 'Report', file: selectedSemData.review2ReportFile },
                                { label: 'PPT', file: selectedSemData.review2PptFile },
                              ].map(doc => (
                                <div key={doc.label} className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-bold text-[#111827]">{doc.label}</span>
                                  {doc.file ? (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                                      ✓ Uploaded
                                    </span>
                                  ) : (
                                    <span className="italic text-slate-400 font-medium">Pending</span>
                                  )}
                                </div>
                              ))}
                            </div>

                            {selectedSemData.review2MentorRemarks && (
                              <div className="p-2.5 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] text-xs text-slate-700">
                                <span className="font-bold text-[#111827]">Remarks: </span>
                                {selectedSemData.review2MentorRemarks}
                                {selectedSemData.review2EvaluatedBy && (
                                  <div className="text-[10px] text-slate-500 mt-1">
                                    Evaluated by {selectedSemData.review2EvaluatedBy}
                                    {selectedSemData.review2EvaluatedAt ? ` • ${selectedSemData.review2EvaluatedAt}` : ''}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Step 4: Final Internship Project Report */}
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-xs font-bold text-[#FF5F38] uppercase tracking-wider">
                            Final Internship Project Report
                          </h3>
                          {selectedSemData.finalReportVerified ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : selectedSemData.finalReportSubmitted ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Submitted ({selectedSemData.finalReportSubmittedAt})
                            </span>
                          ) : bothReviewsDone ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Sparkles className="w-3.5 h-3.5" /> Unlocked • Awaiting Student Submission
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-500 border border-[#EADBD0]">
                              <Lock className="w-3.5 h-3.5" /> Locked until Review 1 &amp; Review 2
                            </span>
                          )}
                        </div>

                        <div className="bg-white border border-[#EADBD0] rounded-xl p-4 space-y-2">
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Report Title: </span>
                            {selectedSemData.reportTitle?.trim() || 'Not provided yet'}
                          </p>
                          <p className="text-sm font-semibold text-[#111827]">
                            <span className="text-slate-500 font-medium">Key Deliverables / Summary: </span>
                            {selectedSemData.reportSummary?.trim() || 'Not provided yet'}
                          </p>
                          {selectedSemData.finalReportMentorRemarks && (
                            <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 mt-2">
                              Verification Remarks: {selectedSemData.finalReportMentorRemarks}
                            </p>
                          )}
                        </div>

                        {selectedSemData.finalReportFile ? (
                          <div className="bg-white border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-[#111827]">
                                Final Report File
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Uploaded</span>
                            </span>
                          </div>
                        ) : (
                          <div className="bg-white border border-[#EADBD0] rounded-xl p-4 text-center text-xs text-slate-400 font-medium">
                            Final internship report file not uploaded yet.
                          </div>
                        )}
                      </div>

                      {/* INTERNSHIP DOCUMENTS MODAL */}
                      {showInternshipDocsModal && (
                        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
                          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[92vh]">
                            <div className="bg-[#FAF2EC] px-6 sm:px-8 py-5 flex items-center justify-between border-b border-[#EADBD0]">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-base sm:text-lg font-black text-[#111827]">
                                      Uploaded Internship Documents
                                    </h3>
                                    <span className="bg-[#FF5F38] text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                                      {displayRegNo}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 font-medium">
                                    {displayName} • {semKey} Semester — Offer Letter, Review 1, Review 2 &amp; Final Report
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setShowInternshipDocsModal(false)}
                                className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>

                            <div className="p-6 sm:p-8 overflow-y-auto space-y-5">
                              {submittedInternshipDocs.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-slate-400 opacity-85 py-12 bg-[#FAF2EC]/50 rounded-2xl border-2 border-dashed border-[#EADBD0] p-8">
                                  <FileText className="w-12 h-12 mb-3 text-slate-300" />
                                  <h3 className="text-base font-black text-slate-600 mb-1">No Documents Uploaded Yet</h3>
                                  <p className="text-xs font-medium text-slate-400 text-center max-w-sm">
                                    Offer letter, Review 1 (Interim Report &amp; PPT), Review 2 (Company Evaluation Sheet, Report &amp; PPT), and Final Report uploaded by {displayName} will appear here.
                                  </p>
                                </div>
                              ) : (
                                <div className="overflow-x-auto border border-[#EADBD0] rounded-2xl shadow-xs">
                                  <table className="w-full text-left text-sm border-collapse bg-white">
                                    <thead>
                                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-black text-[#111827] uppercase tracking-wider">
                                        <th className="py-3.5 px-5">Document Title &amp; File</th>
                                        <th className="py-3.5 px-4">Stage / Review</th>
                                        <th className="py-3.5 px-4">Uploaded Date</th>
                                        <th className="py-3.5 px-4">File Size</th>
                                        <th className="py-3.5 px-5 text-right">Action</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EADBD0]">
                                      {submittedInternshipDocs.map((docItem) => (
                                        <tr key={docItem.key} className="hover:bg-[#FAF2EC]/40 transition-colors">
                                          <td className="py-4 px-5">
                                            <div className="flex items-center gap-3">
                                              <div className="w-9 h-9 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center text-[#FF5F38] shrink-0">
                                                <FileText className="w-4 h-4" />
                                              </div>
                                              <div className="min-w-0">
                                                <p className="font-extrabold text-sm text-[#111827] leading-tight">{docItem.label}</p>
                                                <p className="text-[11px] text-slate-500 font-mono truncate max-w-[260px] mt-0.5">
                                                  {docItem.file.name}
                                                </p>
                                              </div>
                                            </div>
                                          </td>
                                          <td className="py-4 px-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                                            <span className="bg-[#0B2E26] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">
                                              {docItem.reviewStage}
                                            </span>
                                          </td>
                                          <td className="py-4 px-4 whitespace-nowrap text-xs font-mono font-bold text-slate-600">
                                            {docItem.file.uploadedAt || 'Uploaded'}
                                          </td>
                                          <td className="py-4 px-4 whitespace-nowrap text-xs font-mono text-slate-500">
                                            {docItem.file.size || '—'}
                                          </td>
                                          <td className="py-4 px-5 whitespace-nowrap text-right">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setShowInternshipDocsModal(false);
                                                openInternshipDocument(
                                                  docItem.file,
                                                  `${docItem.reviewStage} — ${docItem.label}`,
                                                  selectedSemData,
                                                  displayName
                                                );
                                              }}
                                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-extrabold rounded-xl transition-all cursor-pointer shadow-sm shadow-[#FF5F38]/20"
                                            >
                                              <span>View / Open</span>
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

                            <div className="p-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-between">
                              <span className="text-xs font-mono text-slate-600 font-semibold">
                                {submittedInternshipDocs.length} of 7 Internship Documents Uploaded
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowInternshipDocsModal(false)}
                                className="px-6 py-2.5 rounded-xl border border-[#EADBD0] bg-white text-slate-700 font-bold hover:bg-slate-100 cursor-pointer text-xs transition"
                              >
                                Close
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* INTERNSHIP PROGRESS TRACKER MODAL */}
                      {showInternshipProgressModal && (
                        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
                          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[92vh]">
                            <div className="bg-[#FAF2EC] px-6 sm:px-8 py-5 flex items-center justify-between border-b border-[#EADBD0]">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-[#0A1628] text-[#FF5F38] flex items-center justify-center shadow-xs">
                                  <Sparkles className="w-5 h-5 text-[#FF5F38]" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-base sm:text-lg font-black text-[#111827]">
                                      Internship Progress Tracker
                                    </h3>
                                    <span className="bg-[#FF5F38] text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                                      {displayRegNo}
                                    </span>
                                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                                      {semKey} Semester
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 font-medium">
                                    {displayName} — Real-time 4-Step Internship &amp; Review Completion
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setShowInternshipProgressModal(false)}
                                className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>

                            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
                              <div className="bg-white border border-[#EADBD0] shadow-sm p-6 sm:p-8 rounded-3xl space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  <div>
                                    <h3 className="text-xl font-black text-[#111827] flex items-center gap-2">
                                      <Sparkles className="w-5 h-5 text-[#FF5F38]" />
                                      <span>{semKey} Semester Internship Progress</span>
                                    </h3>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                      Onboarding, Review 1 (CIA), Review 2 (ESE), and Final Report verification for {displayName}
                                    </p>
                                  </div>
                                  <span className="text-3xl font-black text-[#FF5F38] font-mono">
                                    {progressInfo.percent}%
                                  </span>
                                </div>

                                <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden border border-[#EADBD0]">
                                  <div
                                    className="bg-gradient-to-r from-blue-600 via-indigo-600 to-[#FF5F38] h-full transition-all duration-500 rounded-full"
                                    style={{ width: `${progressInfo.percent}%` }}
                                  />
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center text-xs">
                                  {progressInfo.steps.map(st => (
                                    <div
                                      key={st.id}
                                      className={`p-3.5 rounded-2xl border transition-all ${st.isDone
                                          ? 'bg-[#FAF2EC] border-[#FF5F38]/30 text-[#111827] font-bold shadow-xs'
                                          : 'bg-slate-50 border-slate-200 text-slate-400'
                                        }`}
                                    >
                                      <div className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">
                                        Step {st.id}
                                      </div>
                                      <div className="text-xs font-black truncate mt-1 text-[#111827]">{st.title}</div>
                                      <div className={`text-xs mt-1.5 font-bold ${st.isDone ? 'text-emerald-700 font-extrabold' : 'text-slate-400'}`}>
                                        {st.isDone ? '✓ Done' : '⏳ Pending'}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                                  <div className="text-lg font-black font-mono text-[#111827]">
                                    {r1Total !== null ? `${r1Total} / 125` : 'Pending'}
                                  </div>
                                  <div className="text-xs font-bold text-slate-500 mt-0.5">Review 1 (CIA)</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                                  <div className="text-lg font-black font-mono text-[#111827]">
                                    {r2Total !== null ? `${r2Total} / 125` : 'Pending'}
                                  </div>
                                  <div className="text-xs font-bold text-slate-500 mt-0.5">Review 2 (ESE)</div>
                                </div>
                                <div className="p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                                  <div className="text-lg font-black font-mono text-[#FF5F38]">
                                    {compositeTotal !== null ? `${compositeTotal} / 250` : 'Pending'}
                                  </div>
                                  <div className="text-xs font-bold text-slate-500 mt-0.5">Total Score</div>
                                </div>
                              </div>
                            </div>

                            <div className="p-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-between">
                              <span className="text-xs font-mono text-slate-600 font-semibold">
                                {progressInfo.steps.filter(s => s.isDone).length}/4 Internship Milestones • {progressInfo.percent}% Complete
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowInternshipProgressModal(false)}
                                className="px-6 py-2.5 rounded-xl border border-[#EADBD0] bg-white text-slate-700 font-bold hover:bg-slate-100 cursor-pointer text-xs transition"
                              >
                                Close
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })() : (
                  /* LEVEL 2: STUDENTS UNDER MENTOR GRID (Matches My Teams Cards Grid) */
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1">
                      {semKey} Semester Students ({filteredSemStudents.length})
                    </h3>

                    {filteredSemStudents.length === 0 ? (
                      <div className="bg-white p-8 rounded-3xl border border-[#EADBD0] text-center space-y-2">
                        <User className="w-8 h-8 mx-auto text-slate-300" />
                        <div className="text-xs font-bold text-slate-600">
                          No students found for {semKey} Semester Internships
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Try clearing your search filter or wait for individual student internship submissions.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {filteredSemStudents.map(student => {
                          const d = student.store?.[semKey];
                          const badge = getStatusBadge(d);
                          const displayName = d?.studentName || student.name;
                          const displayReg = d?.registerNo || student.regNo || 'N/A';

                          return (
                            <button
                              key={student.key}
                              type="button"
                              onClick={() => setSelectedInternshipStudentKey(student.key)}
                              className="text-left p-5 rounded-3xl bg-white border border-[#EADBD0] hover:border-[#FF5F38] hover:shadow-md transition-all cursor-pointer group flex flex-col h-full justify-between"
                            >
                              <div className="space-y-2.5 w-full">
                                <div className="font-black text-base text-[#111827] group-hover:text-[#FF5F38] transition-colors leading-snug">
                                  {displayName}
                                </div>

                                <div className="text-xs font-bold text-slate-500">
                                  USN: {displayReg}
                                </div>

                                <div className="pt-1 flex flex-wrap items-center gap-1.5">
                                  <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
                                    {badge.text}
                                  </span>
                                </div>

                                {d?.companyName?.trim() && (
                                  <div className="mt-2 p-2.5 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] text-xs">
                                    <div className="font-extrabold text-[#111827] truncate flex items-center gap-1.5">
                                      <Building2 className="w-3.5 h-3.5 text-[#FF5F38] shrink-0" />
                                      <span className="truncate">{d.companyName}</span>
                                    </div>
                                    {d.roleTitle?.trim() && (
                                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                        {d.roleTitle}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="text-xs text-slate-500 font-bold flex items-center justify-between gap-1.5 mt-4 border-t border-[#EADBD0] pt-3 w-full group-hover:text-[#FF5F38] transition-colors">
                                <span className="truncate flex items-center gap-1.5">
                                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>View internship details</span>
                                </span>
                                <ChevronRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

        </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: ADD COMPREHENSIVE PROJECT DIARY REVIEW ENTRY                        */}
      {/* ========================================================================= */}
      {showReviewModal && currentTeam && (
        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 my-8 shadow-2xl max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between border-b border-[#EADBD0] pb-4">
              <div>
                <h3 className="text-lg font-black text-[#111827]">
                  New Official Project Review Entry — {currentTeam.id}
                </h3>
                <p className="text-xs text-slate-500">Record attendance, demonstrated progress, mentor feedback & assigned tasks</p>
              </div>
              <button
                onClick={() => setShowReviewModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Review Number</label>
                  <input
                    type="text"
                    required
                    value={reviewForm.reviewNumber}
                    onChange={e => setReviewForm({ ...reviewForm, reviewNumber: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Review Date</label>
                  <input
                    type="date"
                    required
                    value={reviewForm.date}
                    onChange={e => setReviewForm({ ...reviewForm, date: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Next Review Date</label>
                  <input
                    type="date"
                    value={reviewForm.nextReviewDate}
                    onChange={e => setReviewForm({ ...reviewForm, nextReviewDate: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              {/* Student Attendance Section */}
              <div className="space-y-2 pt-2 border-t border-[#EADBD0]">
                <label className="block font-extrabold text-slate-800">Record Student Attendance</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentTeam.members.map(m => {
                    const status = reviewForm.attendanceMap[m.name] || 'Present';
                    return (
                      <div key={m.regNo} className="p-3 bg-[#FAF2EC] rounded-2xl border border-[#EADBD0] flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-800">{m.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">USN: {m.regNo}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setReviewForm({
                              ...reviewForm,
                              attendanceMap: { ...reviewForm.attendanceMap, [m.name]: 'Present' }
                            })}
                            className={`px-3 py-1 rounded-xl font-bold text-[11px] cursor-pointer ${status === 'Present' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600'
                              }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setReviewForm({
                              ...reviewForm,
                              attendanceMap: { ...reviewForm.attendanceMap, [m.name]: 'Absent' }
                            })}
                            className={`px-3 py-1 rounded-xl font-bold text-[11px] cursor-pointer ${status === 'Absent' ? 'bg-red-600 text-white' : 'bg-white border text-slate-600'
                              }`}
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Work Completed & Demonstrated */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Work Completed Since Last Review</label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Students completed database setup and authentication modules."
                    value={reviewForm.workCompleted}
                    onChange={e => setReviewForm({ ...reviewForm, workCompleted: e.target.value })}
                    className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Work Demonstrated by Students</label>
                  <textarea
                    rows="3"
                    placeholder="Demonstrated user login, dashboard rendering and API calls."
                    value={reviewForm.workDemonstrated}
                    onChange={e => setReviewForm({ ...reviewForm, workDemonstrated: e.target.value })}
                    className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                  />
                </div>
              </div>

              {/* Progress & Stage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Current Progress %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={reviewForm.progressPercent}
                    onChange={e => setReviewForm({ ...reviewForm, progressPercent: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Current Project Stage</label>
                  <select
                    value={reviewForm.stage}
                    onChange={e => setReviewForm({ ...reviewForm, stage: e.target.value })}
                    className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-bold"
                  >
                    {PROJECT_STAGES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mentor Observations & Feedback */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Problems & Challenges Faced by Students</label>
                <input
                  type="text"
                  placeholder="Students are facing issues with API exception handling."
                  value={reviewForm.problemsFaced}
                  onChange={e => setReviewForm({ ...reviewForm, problemsFaced: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mentor Observations</label>
                <input
                  type="text"
                  placeholder="Authentication module is working, but error handling needs improvement."
                  value={reviewForm.mentorObservations}
                  onChange={e => setReviewForm({ ...reviewForm, mentorObservations: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-extrabold text-[#0B2E26] mb-1">Official Mentor Feedback & Instructions</label>
                <textarea
                  rows="3"
                  required
                  placeholder="Complete the dashboard and improve API error handling before the next review."
                  value={reviewForm.mentorFeedback}
                  onChange={e => setReviewForm({ ...reviewForm, mentorFeedback: e.target.value })}
                  className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                />
              </div>

              {/* Tasks Given Table */}
              <div className="space-y-2 pt-2 border-t border-[#EADBD0]">
                <div className="flex items-center justify-between">
                  <label className="block font-extrabold text-slate-800">Tasks Given to Students</label>
                  <button
                    type="button"
                    onClick={() => setReviewForm({
                      ...reviewForm,
                      tasks: [...reviewForm.tasks, { task: '', student: currentTeam.members[0]?.name || '', deadline: '' }]
                    })}
                    className="text-xs font-bold text-[#FF5F38] hover:underline cursor-pointer"
                  >
                    + Add Task Row
                  </button>
                </div>

                {reviewForm.tasks.map((tk, tIdx) => (
                  <div key={tIdx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Task description (e.g. Complete dashboard UI)"
                      value={tk.task}
                      onChange={e => {
                        const copy = [...reviewForm.tasks];
                        copy[tIdx].task = e.target.value;
                        setReviewForm({ ...reviewForm, tasks: copy });
                      }}
                      className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs"
                    />
                    <select
                      value={tk.student}
                      onChange={e => {
                        const copy = [...reviewForm.tasks];
                        copy[tIdx].student = e.target.value;
                        setReviewForm({ ...reviewForm, tasks: copy });
                      }}
                      className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-semibold"
                    >
                      {currentTeam.members.map(m => (
                        <option key={m.regNo} value={m.name}>{m.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={tk.deadline}
                      onChange={e => {
                        const copy = [...reviewForm.tasks];
                        copy[tIdx].deadline = e.target.value;
                        setReviewForm({ ...reviewForm, tasks: copy });
                      }}
                      className="px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-mono"
                    />
                  </div>
                ))}
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-[#EADBD0] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#EADBD0] text-slate-600 font-bold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#FF5F38] hover:bg-[#E54D26] text-white font-extrabold shadow-md cursor-pointer"
                >
                  Save Permanent Diary Entry
                </button>
              </div>

            </form>
          </div>
        </div>
      )}


      {/* MODAL: UPLOAD DOCUMENT */}
      {showDocModal && currentTeam && (
        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-[#EADBD0] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black text-[#111827]">Upload Project Document</h3>
            <form onSubmit={handleDocSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mid-Term Progress Report & Model Benchmarks"
                  value={newDocForm.title}
                  onChange={e => setNewDocForm({ ...newDocForm, title: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Document Type</label>
                <select
                  value={newDocForm.type}
                  onChange={e => setNewDocForm({ ...newDocForm, type: e.target.value })}
                  className="w-full p-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-bold"
                >
                  <option value="Proposal">Project Proposal</option>
                  <option value="Synopsis">Synopsis</option>
                  <option value="SRS">Software Requirement Specification (SRS)</option>
                  <option value="Progress Report">Progress Report</option>
                  <option value="Presentation">PPT Presentation Deck</option>
                  <option value="Final Report">Final Report</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowDocModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#0B2E26] text-white rounded-xl font-bold">Upload Document</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== TEAM PROJECT DIARY MODAL ==================== */}
      {showTeamDiaryModal && currentTeam && (
        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="bg-[#FAF2EC] px-6 sm:px-8 py-5 flex items-center justify-between border-b border-[#EADBD0]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center font-black shrink-0 shadow-sm">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="bg-[#111827] text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                      {currentTeam.id}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {currentTeam.currentSemester || selectedSemester || 'Project Supervision'}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#111827]">
                    Official Project Diary — {currentTeam.id}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Topic: {currentTeam.projectTitle || currentTeam.domain || 'Topic Pending'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-white px-3 py-1.5 rounded-2xl border border-[#EADBD0] text-slate-700 hidden sm:inline-block">
                  {getTeamDiaryList(currentTeam).length} Entries Recorded
                </span>
                <button
                  type="button"
                  onClick={() => setShowTeamDiaryModal(false)}
                  className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body / Table */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
              {getTeamDiaryList(currentTeam).length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-400 opacity-80 py-12 bg-[#FAF2EC]/50 rounded-2xl border-2 border-dashed border-[#EADBD0] p-8">
                  <Clock className="w-12 h-12 mb-3 text-slate-300" />
                  <h3 className="text-base font-black text-slate-600 mb-1">No Reviews Recorded Yet</h3>
                  <p className="text-xs font-medium text-slate-400 text-center max-w-xs">
                    Student review submissions for this team will appear here in the official project diary table for mentor evaluation and sign-off.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#EADBD0] rounded-2xl shadow-xs">
                  <table className="w-full text-left text-sm border-collapse bg-white">
                    <thead>
                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-black text-[#111827] uppercase tracking-wider">
                        <th className="py-3.5 px-4">Review #</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Stage</th>
                        <th className="py-3.5 px-4">Work Completed & Demo</th>
                        <th className="py-3.5 px-4">Attendance</th>
                        <th className="py-3.5 px-4">Mentor Feedback & Tasks</th>
                        <th className="py-3.5 px-4 text-center">Status / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBD0]">
                      {getTeamDiaryList(currentTeam)
                        .map((entry, idx) => (
                          <tr key={entry.id} className="hover:bg-[#FAF2EC]/30 transition-colors">
                            <td className="py-4 px-4 whitespace-nowrap">
                              <span className="bg-[#FF5F38] text-white text-xs font-extrabold px-3 py-1 rounded-full font-mono">
                                {entry.reviewNumber || `Review ${String(idx + 1).padStart(2, '0')}`}
                              </span>
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap text-xs font-bold text-slate-600 font-mono">
                              {entry.date}
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap">
                              <span className="text-xs font-bold text-slate-800 bg-[#FAF2EC] px-2.5 py-1 rounded-lg border border-[#EADBD0]">
                                {entry.stage || 'Development'}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-xs text-slate-700 min-w-[200px] max-w-xs">
                              <p className="font-semibold text-[#111827] line-clamp-2">{entry.workCompleted}</p>
                              {entry.workDemonstrated && (
                                <p className="text-[11px] text-slate-500 mt-1 italic line-clamp-1">Demo: {entry.workDemonstrated}</p>
                              )}
                              {entry.problemsFaced && (
                                <p className="text-[10px] text-amber-700 mt-1 font-medium line-clamp-1">⚠️ Challenges: {entry.problemsFaced}</p>
                              )}
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap text-xs">
                              <div className="flex flex-wrap gap-1 max-w-[160px]">
                                {currentTeam.members.map(m => {
                                  const isPresent = (entry.studentsPresent || []).includes(m.name) || (entry.attendanceMap && entry.attendanceMap[m.name] === 'Present');
                                  return (
                                    <span key={m.regNo} className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${isPresent ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700 opacity-60'}`}>
                                      {m.name.split(' ')[0]} ({isPresent ? 'P' : 'A'})
                                    </span>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-xs min-w-[180px] max-w-xs">
                              {entry.status === 'Pending' ? (
                                <span className="text-amber-700 font-bold text-xs bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg inline-block">
                                  Pending Evaluation
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  <div className="bg-emerald-50/70 border border-emerald-200/60 p-2 rounded-xl text-slate-700 leading-snug">
                                    <span className="font-bold text-[#0B2E26] text-[10px] block">Feedback:</span>
                                    <span className="line-clamp-2 font-medium">{entry.mentorFeedback}</span>
                                  </div>
                                  {entry.tasksGivenList && entry.tasksGivenList.length > 0 && (
                                    <div className="text-[10px] text-slate-600 font-medium">
                                      <strong>{entry.tasksGivenList.length} Task(s) Assigned</strong>
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 whitespace-nowrap text-center">
                              {entry.status === 'Pending' ? (
                                <button
                                  type="button"
                                  onClick={() => openEvaluationModal(entry)}
                                  className="px-3.5 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5 mx-auto"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Evaluate & Approve</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold">
                                  <CheckCircle2 className="w-3 h-3" /> Approved
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex justify-end">
              <button
                type="button"
                onClick={() => setShowTeamDiaryModal(false)}
                className="px-6 py-2.5 rounded-xl border border-[#EADBD0] text-slate-600 font-bold hover:bg-slate-100 cursor-pointer text-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW PROJECT DOCUMENTS MODAL                                              */}
      {/* ========================================================================= */}
      {showTeamDocsModal && currentTeam && (
        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
          <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-4xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[88vh]">

            {/* Modal Header */}
            <div className="bg-[#FAF2EC] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#EADBD0]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#0B2E26] text-white flex items-center justify-center shadow-xs shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-[#111827] whitespace-nowrap">
                      Uploaded Project Documents
                    </h3>
                    <span className="bg-[#FF5F38] text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      {formatMentorTeamId(currentTeam)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                    {currentTeam.projectTitle || 'Review Reports, Presentations & Project Submissions'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {previewDoc && (
                  <button
                    type="button"
                    onClick={closePreviewDoc}
                    className="bg-white hover:bg-slate-100 px-3 py-2 rounded-xl border border-[#EADBD0] text-slate-700 font-bold text-xs transition cursor-pointer shrink-0"
                  >
                    ← Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    closePreviewDoc();
                    setShowTeamDocsModal(false);
                  }}
                  className="bg-white hover:bg-slate-100 p-2 rounded-xl border border-[#EADBD0] text-slate-500 transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto">
              {previewDoc ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0]">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#111827] truncate">{previewDoc.fileName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {previewDoc.type || 'Document'} • {previewDoc.size} • {previewDoc.uploadedAt}
                      </p>
                    </div>
                    {(previewDoc.blobUrl || previewDoc.dataUrl) && (
                      <a
                        href={previewDoc.blobUrl || previewDoc.dataUrl}
                        download={previewDoc.fileName}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-[#EADBD0] text-xs font-bold text-[#111827] transition shrink-0"
                      >
                        Download
                      </a>
                    )}
                  </div>

                  {previewDoc.loading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-slate-500 text-xs font-semibold gap-3">
                      <div className="w-6 h-6 border-2 border-[#FF5F38]/30 border-t-[#FF5F38] rounded-full animate-spin" />
                      <span>Loading document...</span>
                    </div>
                  ) : previewDoc.error ? (
                    <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium text-center">
                      {previewDoc.error}
                    </div>
                  ) : previewDoc.isPdf && previewDoc.blobUrl ? (
                    <iframe
                      src={previewDoc.blobUrl}
                      title={previewDoc.fileName}
                      className="w-full h-[60vh] rounded-2xl border border-[#EADBD0] bg-white"
                    />
                  ) : previewDoc.isImage && previewDoc.blobUrl ? (
                    <div className="flex items-center justify-center bg-[#FAF2EC]/50 rounded-2xl border border-[#EADBD0] p-4">
                      <img
                        src={previewDoc.blobUrl}
                        alt={previewDoc.fileName}
                        className="max-h-[60vh] rounded-xl object-contain"
                      />
                    </div>
                  ) : previewDoc.textContent !== null && previewDoc.textContent !== undefined ? (
                    <pre className="w-full max-h-[60vh] overflow-auto p-4 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-xs font-mono text-[#111827] whitespace-pre-wrap">
                      {previewDoc.textContent}
                    </pre>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-6 rounded-2xl bg-[#FAF2EC]/60 border border-[#EADBD0] text-center space-y-3">
                      <FileText className="w-10 h-10 text-[#FF5F38]" />
                      <div className="space-y-1 max-w-md">
                        <p className="text-sm font-bold text-[#111827]">{previewDoc.fileName}</p>
                        <p className="text-xs text-slate-500">
                          Browser inline preview is supported for PDF, images, and text files. Office files (DOCX/PPTX) cannot be rendered directly in the browser—use the Download button above to open it locally.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (currentTeam.documents || []).length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-400 opacity-80 py-14 bg-[#FAF2EC]/50 rounded-2xl border-2 border-dashed border-[#EADBD0] p-8">
                  <FileText className="w-11 h-11 mb-3 text-slate-300" />
                  <h3 className="text-base font-black text-slate-600 mb-1">No Documents Uploaded Yet</h3>
                  <p className="text-xs font-medium text-slate-400 text-center max-w-sm">
                    Project documents submitted by students or uploaded by mentors will appear here.
                  </p>
                </div>
              ) : (
                <div className="border border-[#EADBD0] rounded-2xl overflow-hidden bg-white">
                  <table className="w-full table-fixed text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[10px] font-black text-slate-600 uppercase tracking-wider">
                        <th className="py-3 px-4 w-[42%]">Document</th>
                        <th className="py-3 px-3 w-[22%]">Phase &amp; Type</th>
                        <th className="py-3 px-3 w-[16%]">Uploaded</th>
                        <th className="py-3 px-4 w-[20%] text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBD0]/70">
                      {(currentTeam.documents || []).map((doc, idx) => (
                        <tr key={doc.id || idx} className="hover:bg-[#FAF2EC]/40 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#FAF2EC] border border-[#EADBD0] flex items-center justify-center text-[#FF5F38] shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-[#111827] truncate" title={doc.fileName || doc.title}>
                                  {doc.fileName || doc.title}
                                </p>
                                <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                                  {doc.size || 'Uploaded'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-[10px] font-bold bg-[#0B2E26] text-white px-2 py-0.5 rounded-md whitespace-nowrap">
                                {doc.type}
                              </span>
                              <span className="text-[10px] font-semibold bg-[#FAF2EC] border border-[#EADBD0] text-slate-700 px-2 py-0.5 rounded-md whitespace-nowrap">
                                {doc.reviewId || 'General'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap font-mono font-semibold text-slate-600">
                            {doc.uploadedAt || doc.date || '—'}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenDocPreview(doc)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-extrabold rounded-xl transition-all cursor-pointer shadow-xs"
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

            {/* Modal Footer */}
            <div className="p-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-between">
              <span className="text-xs font-mono text-slate-600 font-semibold">
                {(currentTeam.documents || []).length} Document{(currentTeam.documents || []).length === 1 ? '' : 's'} Total
              </span>
              <button
                type="button"
                onClick={() => {
                  closePreviewDoc();
                  setShowTeamDocsModal(false);
                }}
                className="px-6 py-2.5 rounded-xl border border-[#EADBD0] bg-white text-slate-700 font-bold hover:bg-slate-100 cursor-pointer text-xs transition"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW & APPROVE PROJECT PROGRESS MODAL                                     */}
      {/* ========================================================================= */}
      {showProgressModal && currentTeam && (() => {
        const teamSteps = getTeamSetupSteps(currentTeam);
        const progressPct = getTeamProgressPercentage(currentTeam);

        return (
          <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
            <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[92vh]">

              {/* Modal Header */}
              <div className="bg-[#FAF2EC] px-6 sm:px-8 py-5 flex items-center justify-between border-b border-[#EADBD0]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#0A1628] text-[#FF5F38] flex items-center justify-center shadow-xs">
                    <Sparkles className="w-5 h-5 text-[#FF5F38]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-[#111827]">
                        Project Setup & Progress Tracker
                      </h3>
                      <span className="bg-[#FF5F38] text-white text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full">
                        {currentTeam.id}
                      </span>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {currentTeam.currentSemester || '6th Semester'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      {currentTeam.id} — Real-time 5-Step Project Setup Completion & Verification
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6">

                {/* 6th Semester Progress Tracker Card (Matches Student View) */}
                <div className="bg-white border border-[#EADBD0] shadow-sm p-6 sm:p-8 rounded-3xl space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-black text-[#111827] flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#FF5F38]" />
                        📊 6th Semester Progress Tracker
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Track real-time completion of your 5-step project setup for {currentTeam.id}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-3xl font-black text-[#FF5F38] font-mono">{progressPct}%</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden border border-[#EADBD0]">
                    <div
                      className="bg-gradient-to-r from-blue-600 via-indigo-600 to-[#FF5F38] h-full transition-all duration-500 rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  {/* 5 Step Boxes (Matching the exact student view) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2 text-center text-xs">
                    {teamSteps.map(s => (
                      <div
                        key={s.id}
                        className={`p-3.5 rounded-2xl border transition-all ${s.isDone
                            ? 'bg-[#FAF2EC] border-[#FF5F38]/30 text-[#111827] font-bold shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                      >
                        <div className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Step {s.id}</div>
                        <div className="text-xs font-black truncate mt-1 text-[#111827]">{s.title}</div>
                        <div className={`text-xs mt-1.5 font-bold ${s.isDone ? 'text-blue-700 font-extrabold' : 'text-slate-400'}`}>
                          {s.isDone ? '✓ Done' : '⏳ Pending'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex items-center justify-between">
                <span className="text-xs font-mono text-slate-600 font-semibold">
                  {teamSteps.filter(s => s.isDone).length}/5 Setup Steps Verified • {progressPct}% Complete
                </span>
                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-[#EADBD0] bg-white text-slate-700 font-bold hover:bg-slate-100 cursor-pointer text-xs transition"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* EVALUATE & APPROVE STUDENT REVIEW MODAL                                   */}
      {/* ========================================================================= */}
      {evaluatingEntry && (
        <div className="mentor-portal-content fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl animate-in fade-in duration-150">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden border border-[#EADBD0] flex flex-col max-h-[92vh]">
            <div className="bg-[#FAF2EC] px-6 py-4 flex items-center justify-between border-b border-[#EADBD0]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#111827]">
                    Evaluate & Approve {evaluatingEntry.reviewNumber}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Team {evaluatingEntry.teamId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEvaluatingEntry(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApproveWithFeedback} className="p-6 overflow-y-auto space-y-4">
              {/* Student Submission Summary Preview */}
              <div className="bg-[#FAF2EC] p-4 rounded-2xl border border-[#EADBD0] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Student Submission Details:</span>
                  <span className="font-mono text-[#FF5F38]">{evaluatingEntry.date}</span>
                </div>
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-[#111827]">Work Completed:</span> {evaluatingEntry.workCompleted}
                </div>
                {evaluatingEntry.workDemonstrated && (
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-[#111827]">Demonstration:</span> {evaluatingEntry.workDemonstrated}
                  </div>
                )}
                {evaluatingEntry.problemsFaced && (
                  <div className="text-xs text-amber-800">
                    <span className="font-bold">Challenges:</span> {evaluatingEntry.problemsFaced}
                  </div>
                )}
              </div>

              {/* Mentor Observations */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mentor Observations</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Observations on progress and code quality..."
                  value={approvalForm.mentorObservations}
                  onChange={e => setApprovalForm({ ...approvalForm, mentorObservations: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#EADBD0] rounded-xl focus:outline-none focus:border-[#FF5F38]"
                />
              </div>

              {/* Mentor Feedback */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mentor Feedback & Guidance *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Feedback and next steps for the team..."
                  value={approvalForm.mentorFeedback}
                  onChange={e => setApprovalForm({ ...approvalForm, mentorFeedback: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#EADBD0] rounded-xl focus:outline-none focus:border-[#FF5F38]"
                />
              </div>

              {/* Next Review Target Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Next Review Target Date</label>
                <input
                  type="date"
                  value={approvalForm.nextReviewDate}
                  onChange={e => setApprovalForm({ ...approvalForm, nextReviewDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#EADBD0] rounded-xl focus:outline-none focus:border-[#FF5F38]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEvaluatingEntry(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Sign Off Diary Entry</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* INTERNSHIP DOCUMENT VIEWER MODAL (OFFER LETTER & FINAL REPORT)            */}
      {/* ========================================================================= */}
      {previewingInternshipDoc && (
        <div
          onClick={e => {
            if (e.target === e.currentTarget) closeInternshipDocument();
          }}
          className="mentor-portal-content fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 font-serif"
        >
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-[#EADBD0] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-[#FAF2EC] border-b border-[#EADBD0] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                  {previewingInternshipDoc.docLabel}
                </span>
                <h3 className="text-base sm:text-lg font-black text-[#111827] truncate">
                  {previewingInternshipDoc.fileMeta?.name}
                </h3>
                <p className="text-xs text-slate-500 font-medium truncate">
                  {previewingInternshipDoc.studentName} ({previewingInternshipDoc.registerNo}) • {previewingInternshipDoc.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={closeInternshipDocument}
                className="p-2 bg-white hover:bg-slate-100 rounded-xl border border-[#EADBD0] text-slate-700 cursor-pointer shrink-0"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#FAF2EC] p-4 rounded-2xl border border-[#EADBD0]">
                <div>
                  <span className="text-slate-500 block">Company &amp; Role</span>
                  <span className="font-bold text-[#111827]">
                    {previewingInternshipDoc.companyName} — {previewingInternshipDoc.roleTitle}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Mode &amp; Duration</span>
                  <span className="font-bold text-[#111827]">
                    {previewingInternshipDoc.workMode}
                    {previewingInternshipDoc.startDate || previewingInternshipDoc.endDate
                      ? ` (${previewingInternshipDoc.startDate || 'N/A'} → ${previewingInternshipDoc.endDate || 'N/A'})`
                      : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">File Info</span>
                  <span className="font-bold text-[#111827]">
                    {previewingInternshipDoc.fileMeta?.size} • {previewingInternshipDoc.fileMeta?.uploadedAt}
                  </span>
                </div>
              </div>

              {previewingInternshipDoc.blobUrl ? (
                previewingInternshipDoc.fileMeta?.mimeType?.startsWith('image/') ? (
                  <div className="bg-slate-50 border border-[#EADBD0] rounded-2xl p-4 flex justify-center">
                    <img
                      src={previewingInternshipDoc.blobUrl}
                      alt={previewingInternshipDoc.fileMeta?.name || 'Uploaded document'}
                      className="max-h-[55vh] object-contain rounded-xl shadow-sm"
                    />
                  </div>
                ) : (
                  <iframe
                    src={previewingInternshipDoc.blobUrl}
                    title={previewingInternshipDoc.fileMeta?.name || 'Uploaded document preview'}
                    className="w-full h-[55vh] rounded-2xl border border-[#EADBD0] bg-slate-50"
                  />
                )
              ) : (
                <div className="p-10 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] text-center space-y-2">
                  <FileText className="w-10 h-10 text-[#FF5F38] mx-auto" />
                  <div className="text-sm font-black text-[#111827]">
                    Preview unavailable for this file metadata
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Large files exceed browser localStorage payload limits so only file metadata ({previewingInternshipDoc.fileMeta?.name}, {previewingInternshipDoc.fileMeta?.size}) was persisted.
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#FAF2EC] border-t border-[#EADBD0] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                Uploaded by {previewingInternshipDoc.studentName} on Student Portal
              </span>
              <div className="flex items-center gap-2.5">
                {previewingInternshipDoc.blobUrl && (
                  <>
                    <a
                      href={previewingInternshipDoc.blobUrl}
                      download={previewingInternshipDoc.fileMeta?.name || 'internship-document'}
                      className="px-4 py-2 bg-[#0B2E26] hover:bg-[#071f1a] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                      Download File
                    </a>
                    <a
                      href={previewingInternshipDoc.blobUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                      Open in New Tab
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={closeInternshipDocument}
                  className="px-4 py-2 bg-white hover:bg-slate-100 text-[#111827] text-xs font-bold rounded-xl border border-[#EADBD0] transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
