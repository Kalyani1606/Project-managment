import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '../../context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { formatAssignedTeamId, getNextTeamSequenceInfo } from '@/lib/teamCode';
import {
  User,
  Users,
  UserCheck,
  Target,
  Lightbulb,
  BookOpen,
  CheckCircle2,
  Lock,
  Send,
  FileText,
  Award,
  Clock,
  Sparkles,
  ChevronRight,
  Eye,
  Check,
  X,
  BarChart3,
  Info,
  MonitorPlay,
  XCircle,
  Save,
  PlusCircle,
  Phone,
  Pencil,
  Mail,
  GraduationCap,
  Hash,
  Building2,
  KeyRound,
  Copy,
  Trash2
} from 'lucide-react';
import Roadmap3D from '../Roadmap3D';
import EReportView from '../common/EReportView';
import SeventhSemesterReview from './SeventhSemesterReview';
import EighthSemesterReview from './EighthSemesterReview';
import ProjectEvaluationCards from '../common/ProjectEvaluationCards';

export default function StudentPortal({ defaultTab = 'dashboard', activeSection = 'all' }) {
  const router = useRouter();
  const {
    data,
    updateStudentProfile,
    createTeam,
    deleteTeam,
    upsertTeamFromServer,
    syncServerTeams,
    getServerSyncEpoch,
    joinTeamByCode,
    sendInvitation,
    respondToInvitation,
    selectMentor,
    setDomainAndTopic,
    addResearchPaper,
    clearResearchPapers,
    submitStudentReviewLog,
    submitProjectProgressUpdate,
    setBasePaper
  } = useApp();

  const { user, refreshUser } = useAuth();
  const displayTeamId = (t) => (t ? formatAssignedTeamId(t, { allTeams: data.teams }) : '2026/001');
  const getTeamLeaderName = (t) => {
    if (!t) return '';
    if (t.leaderName) return t.leaderName;
    if (t.creatorName) return t.creatorName;
    const leaderEmailLower = t.leaderEmail?.toLowerCase();
    const matchedMember = (t.members || []).find(
      (m) =>
        (leaderEmailLower && m.email?.toLowerCase() === leaderEmailLower) ||
        ['Team Leader', 'Team Lead', 'Team Creator'].includes(m.role)
    );
    return matchedMember?.name || t.leaderEmail || 'Team Leader';
  };

  // Merge true auth user with the fallback profile so names/emails display properly
  const profile = {
    ...data.studentProfile,
    ...(data.currentUser || {}),
    ...(user || {}),
    email: user?.email || user?.collegeEmail || data.currentUser?.email || data.studentProfile.email,
    fullName: user?.name || data.currentUser?.fullName || data.studentProfile.fullName,
    registerNo: user?.studentProfile?.rollNumber || user?.rollNumber || data.currentUser?.registerNo || data.studentProfile.registerNo,
    phone: user?.studentProfile?.phoneNumber || user?.phoneNumber || user?.phone || data.currentUser?.phone || data.studentProfile.phone || '',
    phoneNumber: user?.studentProfile?.phoneNumber || user?.phoneNumber || user?.phone || data.currentUser?.phone || data.studentProfile.phone || '',
  };
  const userTeam = data.teams.find(t =>
    (t.leaderEmail && profile.email && t.leaderEmail.toLowerCase() === profile.email.toLowerCase()) ||
    (t.members && profile.email && t.members.some(m => m.email && m.email.toLowerCase() === profile.email.toLowerCase()))
  );

  const isTeamLeader = Boolean(
    userTeam && (
      !userTeam.leaderEmail ||
      (profile.email && userTeam.leaderEmail.toLowerCase() === profile.email.toLowerCase()) ||
      (user?.id && userTeam.creatorId && userTeam.creatorId === user.id)
    )
  );

  const pendingInvitations = (data.teams || []).filter(t =>
    t.invitations?.some(inv => inv.email && profile.email && inv.email.toLowerCase() === profile.email.toLowerCase() && inv.status === 'Pending')
  );

  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const [selectedSemester, setSelectedSemester] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('targetSemester');
      if (stored) {
        localStorage.removeItem('targetSemester');
        return stored;
      }
    }
    return 'Capstone Phase 1';
  });
  const [showEReportModal, setShowEReportModal] = useState(false);
  const [showReviewSubmitModal, setShowReviewSubmitModal] = useState(false);
  const [mentorInputText, setMentorInputText] = useState('');
  const [mentorRequestStatus, setMentorRequestStatus] = useState('');
  const [mentorRequestError, setMentorRequestError] = useState('');
  const [isSendingMentorReq, setIsSendingMentorReq] = useState(false);
  const [staffMentors, setStaffMentors] = useState([]);
  const [isMentorDropdownOpen, setIsMentorDropdownOpen] = useState(false);
  const mentorDropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (mentorDropdownRef.current && !mentorDropdownRef.current.contains(e.target)) {
        setIsMentorDropdownOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setIsMentorDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);
  const [highlightedInviteId, setHighlightedInviteId] = useState(null);
  const [deepLinkDecision, setDeepLinkDecision] = useState(null);
  const [reviewFormData, setReviewFormData] = useState({
    reviewNumber: '',
    date: new Date().toISOString().split('T')[0],
    nextReviewDate: '',
    attendanceMap: {},
    workCompleted: '',
    workDemonstrated: '',
    progressPercent: 50,
    stage: 'Development',
    problemsFaced: '',
    mentorObservations: '',
    mentorFeedback: '',
    tasks: [{ task: '', student: '', deadline: '' }]
  });
  const [showProgressUpdateModal, setShowProgressUpdateModal] = useState(false);
  const [progressUpdateForm, setProgressUpdateForm] = useState({
    stage: userTeam?.currentStage || 'Development',
    progress: userTeam?.progress || 50,
    notes: ''
  });
  const [saveStatus, setSaveStatus] = useState('');
  const storageKey = `isSemesterCompleted_${profile.email}`;
  const [isSemesterCompleted, setIsSemesterCompleted] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(storageKey) === 'true';
    }
    return false;
  });

  const studentTeamDiary = userTeam?.dbId
    ? (Array.isArray(userTeam.projectDiary) ? userTeam.projectDiary : [])
    : (data.projectDiary || []).filter(d => d.teamId === userTeam?.id);

  useEffect(() => {
    if (showReviewSubmitModal && userTeam) {
      const initialAttendance = {};
      (userTeam.members || []).forEach(m => {
        initialAttendance[m.name] = 'Present';
      });
      const defaultNum = `Review ${String(studentTeamDiary.length + 1).padStart(2, '0')}`;
      setReviewFormData(prev => ({
        ...prev,
        reviewNumber: prev.reviewNumber || defaultNum,
        attendanceMap: initialAttendance
      }));
    }
  }, [showReviewSubmitModal, userTeam, data.projectDiary]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, String(isSemesterCompleted));
    }
  }, [isSemesterCompleted, storageKey]);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ ...profile });

  const [inviteEmail, setInviteEmail] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [dbIncomingInvitations, setDbIncomingInvitations] = useState([]);
  const [teamActionStatus, setTeamActionStatus] = useState(null);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [isJoiningByCode, setIsJoiningByCode] = useState(false);
  const [respondingInviteId, setRespondingInviteId] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState(false);
  const [isDeletingTeam, setIsDeletingTeam] = useState(false);

  const refreshServerTeamState = async () => {
    if (!user?.id) return;
    const epochBeforeFetch = getServerSyncEpoch ? getServerSyncEpoch() : undefined;
    try {
      const [teamsRes, invitesRes] = await Promise.all([
        fetch('/api/teams', { cache: 'no-store' }),
        fetch('/api/teams/invitations', { cache: 'no-store' }),
      ]);
      if (teamsRes.ok) {
        const teamsPayload = await teamsRes.json();
        if (Array.isArray(teamsPayload?.teams)) {
          syncServerTeams(teamsPayload.teams, user?.email || profile.email, epochBeforeFetch);
        }
      }
      if (invitesRes.ok) {
        const invitesPayload = await invitesRes.json();
        if (Array.isArray(invitesPayload?.incoming)) {
          setDbIncomingInvitations(
            invitesPayload.incoming.filter((inv) => inv.status === 'PENDING')
          );
        }
      }
    } catch (err) {
      console.warn('Unable to refresh server team state:', err);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const inviteIdParam = params.get('inviteId');
      const decisionParam = params.get('decision');
      if (inviteIdParam) {
        setHighlightedInviteId(inviteIdParam);
        setDeepLinkDecision(decisionParam || null);
        setActiveTab('semester');
      }
    }
  }, []);

  const refreshStaffMentors = async () => {
    try {
      const res = await fetch('/api/staff', { cache: 'no-store' });
      if (res.ok) {
        const payload = await res.json();
        if (Array.isArray(payload?.staff)) {
          setStaffMentors(payload.staff);
        }
      }
    } catch {
      // keep silent fallback
    }
  };

  useEffect(() => {
    refreshStaffMentors();
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let lastSync = Date.now();
    refreshServerTeamState();

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      lastSync = Date.now();
      refreshServerTeamState();
    }, 30000);

    const onFocusOrVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSync < 2000) return;
      lastSync = now;
      refreshServerTeamState();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocusOrVis);
      document.addEventListener('visibilitychange', onFocusOrVis);
    }

    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocusOrVis);
        document.removeEventListener('visibilitychange', onFocusOrVis);
      }
    };
  }, [user?.id, user?.email]);

  const [domain, setDomain] = useState(() => {
    if (!userTeam?.domain) return 'Artificial Intelligence';
    const presets = ['Artificial Intelligence', 'Machine Learning', 'Web Development', 'Cybersecurity', 'IoT', 'Cloud Computing', 'Data Science'];
    return presets.includes(userTeam.domain) ? userTeam.domain : 'Others';
  });
  const [customDomain, setCustomDomain] = useState(() => {
    if (!userTeam?.domain) return '';
    const presets = ['Artificial Intelligence', 'Machine Learning', 'Web Development', 'Cybersecurity', 'IoT', 'Cloud Computing', 'Data Science'];
    return presets.includes(userTeam.domain) ? '' : userTeam.domain;
  });
  const [domainReason, setDomainReason] = useState(userTeam?.domainReason || '');
  const [projectTitle, setProjectTitle] = useState(userTeam?.projectTitle || '');
  const [problemStatement, setProblemStatement] = useState(userTeam?.problemStatement || '');
  const [shortDescription, setShortDescription] = useState(userTeam?.shortDescription || '');

  useEffect(() => {
    if (userTeam) {
      if (userTeam.domain) {
        const presets = ['Artificial Intelligence', 'Machine Learning', 'Web Development', 'Cybersecurity', 'IoT', 'Cloud Computing', 'Data Science'];
        if (presets.includes(userTeam.domain)) {
          setDomain(userTeam.domain);
        } else {
          setDomain('Others');
          setCustomDomain(userTeam.domain);
        }
      }
      if (userTeam.domainReason) setDomainReason(userTeam.domainReason);
      if (userTeam.projectTitle) setProjectTitle(userTeam.projectTitle);
      if (userTeam.problemStatement) setProblemStatement(userTeam.problemStatement);
      if (userTeam.shortDescription) setShortDescription(userTeam.shortDescription);
    }
  }, [
    userTeam?.id,
    userTeam?.domain,
    userTeam?.domainReason,
    userTeam?.projectTitle,
    userTeam?.problemStatement,
    userTeam?.shortDescription,
    activeSection,
  ]);

  const syncTeamProjectToServer = async (teamObj, projectPayload) => {
    if (!user?.id || !teamObj) return null;
    const teamKey = teamObj.dbId || teamObj.id || teamObj.teamName || teamObj.name;
    if (!teamKey) return null;
    const res = await fetch(`/api/teams/${encodeURIComponent(teamKey)}/project`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expectedEmail: profile.email || '',
        ...projectPayload,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (res.status === 409 && payload?.sessionMismatch) {
      await refreshUser();
      await refreshServerTeamState();
      return null;
    }
    if (res.ok && payload?.team) {
      upsertTeamFromServer(payload.team);
      return payload.team;
    }
    return null;
  };

  // Backfill any previously local-only domain/papers from this browser into Supabase once
  const autoSyncedProjectKeyRef = useRef('');
  useEffect(() => {
    if (!user?.id || !userTeam?.dbId) return;
    const hasLocalDomain = Boolean(userTeam.domain && userTeam.projectTitle);
    const hasLocalPapers = Array.isArray(userTeam.researchPapers) && userTeam.researchPapers.length > 0;
    const needsBackfill = (hasLocalDomain || hasLocalPapers) && !userTeam.hasLiteratureMeta;
    const syncKey = `${userTeam.dbId}:${userTeam.domain || ''}:${userTeam.projectTitle || ''}:${(userTeam.researchPapers || []).length}`;
    if (!needsBackfill || autoSyncedProjectKeyRef.current === syncKey) return;
    autoSyncedProjectKeyRef.current = syncKey;
    syncTeamProjectToServer(userTeam, {
      ...(hasLocalDomain
        ? {
            domain: userTeam.domain,
            domainReason: userTeam.domainReason || '',
            projectTitle: userTeam.projectTitle,
            problemStatement: userTeam.problemStatement || '',
            shortDescription: userTeam.shortDescription || '',
          }
        : {}),
      ...(hasLocalPapers
        ? {
            researchPapers: userTeam.researchPapers,
            basePaper: userTeam.basePaper || null,
          }
        : {}),
    }).catch(() => {});
  }, [
    user?.id,
    userTeam?.dbId,
    userTeam?.domain,
    userTeam?.projectTitle,
    userTeam?.hasLiteratureMeta,
    userTeam?.researchPapers?.length,
  ]);

  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isExtracting, setIsExtracting] = useState(false);

  const steps = [
    { id: 1, title: 'Create Team', isDone: !!userTeam },
    { id: 2, title: 'Add Members', isDone: !!userTeam && (userTeam.members || []).length >= 2 },
    { id: 3, title: 'Select Mentor', isDone: !!userTeam && !!userTeam.mentorId },
    { id: 4, title: 'Domain & Topic', isDone: !!userTeam && !!userTeam.domain && !!userTeam.projectTitle },
    { id: 5, title: '5 Research Papers', isDone: !!userTeam && (userTeam.researchPapers || []).length >= 5 }
  ];

  const completedStepsCount = steps.filter(s => s.isDone).length;
  const progressPercentage = Math.round((completedStepsCount / steps.length) * 100);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    updateStudentProfile(profileForm);
    try {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: profileForm.phone,
          phoneNumber: profileForm.phone,
          bio: profileForm.bio,
          skills: profileForm.skills,
          github: profileForm.github,
          linkedin: profileForm.linkedin,
        }),
      });
    } catch (err) {
      console.error('Failed to sync profile phone number with backend:', err);
    }
    setIsEditingProfile(false);
  };

  const handleCreateTeamSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (isCreatingTeam) return;
    setIsCreatingTeam(true);
    setTeamActionStatus(null);

    let createdServerTeam = null;
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semester: 6,
          expectedEmail: profile.email || '',
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.status === 409 && payload?.sessionMismatch) {
        await refreshUser();
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'info',
          message: payload.error || 'Signed-in student account changed in another tab. Synced to active account.',
        });
        return;
      }
      if (res.ok && payload?.team) {
        createdServerTeam = payload.team;
      } else if (user?.id && !res.ok) {
        setTeamActionStatus({
          type: 'error',
          message: payload?.error || 'Could not create team.',
        });
        return;
      }
    } catch (err) {
      console.warn('Backend team sync deferred:', err);
      if (user?.id) {
        setTeamActionStatus({
          type: 'error',
          message: 'Could not reach database to create team. Please retry.',
        });
        return;
      }
    } finally {
      setIsCreatingTeam(false);
    }

    const created = createTeam('', profile, createdServerTeam);
    const assignedId = formatAssignedTeamId(created, { allTeams: [...(data.teams || []), created] });
    setTeamActionStatus({
      type: 'success',
      message: `Team ${assignedId} created! Share your unique join code ${created?.joinCode || ''} or invite teammates via email below. After mentor assignment, your ID will include your mentor's 3-letter code.`,
    });
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = inviteEmail.trim();
    if (!cleanEmail || !userTeam || isInviting) return;

    setIsInviting(true);
    setTeamActionStatus(null);

    try {
      const teamKey = userTeam.dbId || userTeam.id || userTeam.teamName || userTeam.name;
      const res = await fetch(`/api/teams/${encodeURIComponent(teamKey)}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, expectedEmail: profile.email || '' }),
      });

      const payload = await res.json().catch(() => ({}));

      if (res.status === 409 && payload?.sessionMismatch) {
        await refreshUser();
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'info',
          message: payload.error || 'Signed-in student switched. View synced to active account.',
        });
        return;
      }

      if (res.ok && payload.success) {
        sendInvitation(userTeam.id, cleanEmail);
        setInviteEmail('');
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'success',
          message:
            payload.message ||
            `Invitation sent to ${cleanEmail}! Check Dev Mailbox or share code ${userTeam.joinCode}.`,
        });
        return;
      }

      // Unauthenticated Demo Mode fallback
      if (res.status === 401 || (!user?.id && res.status === 404)) {
        sendInvitation(userTeam.id, cleanEmail);
        setInviteEmail('');
        setTeamActionStatus({
          type: 'success',
          message: `Invitation queued for ${cleanEmail} (Demo Mode). You can also share code ${userTeam.joinCode || ''}.`,
        });
        return;
      }

      setTeamActionStatus({
        type: 'error',
        message: payload.error || 'Failed to send invitation. Please verify the email or share your team join code instead.',
      });
    } catch (err) {
      sendInvitation(userTeam.id, cleanEmail);
      setInviteEmail('');
      setTeamActionStatus({
        type: 'info',
        message: `Invitation saved locally for ${cleanEmail}. Share join code ${userTeam.joinCode || ''} so they can join immediately.`,
      });
    } finally {
      setIsInviting(false);
    }
  };

  const handleCopyJoinCode = async () => {
    const code = userTeam?.joinCode;
    if (!code) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setTeamActionStatus({
        type: 'info',
        message: `Team join code: ${code}`,
      });
    }
  };

  const handleJoinByCodeSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = joinCodeInput.trim().toUpperCase();
    if (!cleanCode || isJoiningByCode) return;

    setIsJoiningByCode(true);
    setTeamActionStatus(null);

    try {
      const res = await fetch('/api/teams/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ joinCode: cleanCode, expectedEmail: profile.email || '' }),
      });
      const payload = await res.json().catch(() => ({}));

      if (res.status === 409 && payload?.sessionMismatch) {
        await refreshUser();
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'info',
          message: payload.error || 'Signed-in student changed. View synced to active account.',
        });
        return;
      }

      if (res.ok && payload.team) {
        joinTeamByCode(cleanCode, profile, payload.team);
        setJoinCodeInput('');
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'success',
          message: payload.message || `Successfully joined "${payload.team.teamName}"!`,
        });
        return;
      }

      if (res.status === 401 || !user?.id) {
        const localResult = joinTeamByCode(cleanCode, profile);
        if (localResult.success) {
          setJoinCodeInput('');
          setTeamActionStatus({
            type: 'success',
            message: `Successfully joined "${localResult.team.name || localResult.team.id}"!`,
          });
        } else {
          setTeamActionStatus({
            type: 'error',
            message: localResult.error,
          });
        }
        return;
      }

      setTeamActionStatus({
        type: 'error',
        message: payload.error || 'Invalid team join code. Please check with your team leader.',
      });
    } catch (err) {
      const localResult = joinTeamByCode(cleanCode, profile);
      if (localResult.success) {
        setJoinCodeInput('');
        setTeamActionStatus({
          type: 'success',
          message: `Joined "${localResult.team.name || localResult.team.id}"!`,
        });
      } else {
        setTeamActionStatus({
          type: 'error',
          message: localResult.error || 'Failed to join team using code.',
        });
      }
    } finally {
      setIsJoiningByCode(false);
    }
  };

  const handleSelectMentorSubmit = async () => {
    const val = mentorInputText.trim() || userTeam?.mentorEmail || userTeam?.mentorName;
    setMentorRequestError('');
    setMentorRequestStatus('');

    if (!val) {
      setMentorRequestError('Please enter a mentor name or email address.');
      return;
    }
    if (!userTeam) {
      setMentorRequestError('Please create or join a team first.');
      return;
    }

    setIsSendingMentorReq(true);
    try {
      const teamKey = userTeam.dbId || userTeam.id || userTeam.teamName || userTeam.name;
      const res = await fetch(`/api/teams/${encodeURIComponent(teamKey)}/mentor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mentorInput: val,
          expectedEmail: profile.email || '',
        }),
      });
      const payload = await res.json().catch(() => ({}));

      if (res.status === 409 && payload?.sessionMismatch) {
        await refreshUser();
        await refreshServerTeamState();
        setMentorRequestError(payload.error || 'Signed-in student switched. View synced to active account.');
        return;
      }

      if (res.ok && payload.success) {
        if (payload.team) {
          upsertTeamFromServer(payload.team);
        } else {
          selectMentor(userTeam.id, val);
        }
        setMentorInputText('');
        await refreshServerTeamState();
        await refreshStaffMentors();
        setMentorRequestStatus(
          payload.message || `Supervision request & email sent to ${val}!`
        );
        return;
      }

      // Demo mode fallback if unauthenticated or local-only team
      if (res.status === 401 || (!user?.id && res.status === 404)) {
        const localRes = selectMentor(userTeam.id, val);
        if (localRes && localRes.success === false) {
          setMentorRequestError(localRes.error);
          return;
        }
        setMentorRequestStatus(`Supervision request sent to ${val}!`);
        return;
      }

      setMentorRequestError(payload.error || 'Failed to send mentor request.');
    } catch {
      const localRes = selectMentor(userTeam.id, val);
      if (localRes && localRes.success === false) {
        setMentorRequestError(localRes.error);
        return;
      }
      setMentorRequestStatus(`Supervision request saved locally for ${val}.`);
    } finally {
      setIsSendingMentorReq(false);
    }
  };

  const handleRespondDbInvitation = async (inviteId, decision) => {
    if (!inviteId || respondingInviteId) return;
    setRespondingInviteId(inviteId);
    setTeamActionStatus(null);
    try {
      const res = await fetch(`/api/teams/invitations/${encodeURIComponent(inviteId)}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: decision === 'Accepted' ? 'ACCEPT' : 'REJECT' }),
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload.success) {
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'success',
          message: payload.message || `Invitation ${decision.toLowerCase()}.`,
        });
      } else {
        setTeamActionStatus({
          type: 'error',
          message: payload.error || 'Failed to respond to invitation.',
        });
      }
    } catch (err) {
      setTeamActionStatus({
        type: 'error',
        message: 'Network error responding to invitation.',
      });
    } finally {
      setRespondingInviteId(null);
    }
  };

  const handleDeleteTeam = async () => {
    if (!userTeam || isDeletingTeam) return;
    setIsDeletingTeam(true);
    setTeamActionStatus(null);
    const removedLabel = displayTeamId(userTeam);

    try {
      const teamKey = userTeam.dbId || userTeam.id || userTeam.teamName || userTeam.name;
      const res = await fetch(`/api/teams/${encodeURIComponent(teamKey)}`, {
        method: 'DELETE',
      });
      const payload = await res.json().catch(() => ({}));

      if (res.ok && payload.success) {
        deleteTeam(userTeam.id);
        setConfirmDeleteTeam(false);
        await refreshServerTeamState();
        setTeamActionStatus({
          type: 'success',
          message: payload.message || `Team "${removedLabel}" has been deleted.`,
        });
        return;
      }

      if (res.status === 401 || (!user?.id && res.status === 404)) {
        deleteTeam(userTeam.id);
        setConfirmDeleteTeam(false);
        setTeamActionStatus({
          type: 'success',
          message: `Team "${removedLabel}" has been deleted.`,
        });
        return;
      }

      setTeamActionStatus({
        type: 'error',
        message: payload.error || 'Failed to delete team.',
      });
    } catch (err) {
      deleteTeam(userTeam.id);
      setConfirmDeleteTeam(false);
      setTeamActionStatus({
        type: 'success',
        message: `Team "${removedLabel}" deleted.`,
      });
    } finally {
      setIsDeletingTeam(false);
    }
  };

  const handleDomainTopicSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!userTeam) {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(''), 4000);
      return;
    }
    const finalDomain = domain === 'Others' ? customDomain : domain;
    setDomainAndTopic(userTeam.id, finalDomain, domainReason, projectTitle, problemStatement, shortDescription);
    try {
      await syncTeamProjectToServer(userTeam, {
        domain: finalDomain,
        domainReason,
        projectTitle,
        problemStatement,
        shortDescription,
      });
    } catch (err) {
      console.warn('Unable to sync domain/topic to server:', err);
    }
    setSaveStatus('success');
    setTimeout(() => setSaveStatus(''), 4000);
  };

  const handleUploadFile = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const existingCount = (userTeam?.researchPapers || []).length;
    const remainingSlots = Math.max(0, 5 - existingCount);
    if (uploadedFiles.length + files.length > remainingSlots) {
      alert(`You can only add ${remainingSlots} more paper${remainingSlots === 1 ? '' : 's'} (max 5 total).`);
      return;
    }
    setUploadedFiles([...uploadedFiles, ...files]);
  };

  const removeUploadedFile = (index) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  const handleExtractDetails = () => {
    if (!userTeam) {
      alert("Please create or join a team first before extracting research papers.");
      return;
    }
    if (uploadedFiles.length === 0) {
      alert("Please upload at least 1 research paper before extracting.");
      return;
    }
    setIsExtracting(true);
    setTimeout(async () => {
      const currentPapers = Array.isArray(userTeam.researchPapers) ? userTeam.researchPapers : [];
      const existingCount = currentPapers.length;
      const aiMockExtracts = [
        { title: "Deep Residual Learning for Image Recognition", authors: "He, K., Zhang, X.", publication: "IEEE CVPR", year: "2016" },
        { title: "Attention Is All You Need", authors: "Vaswani, A., et al.", publication: "NeurIPS", year: "2017" },
        { title: "YOLOv7: Trainable bag-of-freebies", authors: "Wang, C. Y., et al.", publication: "CVPR", year: "2023" },
        { title: "ImageNet Classification with Deep Convolutional Neural Networks", authors: "Krizhevsky, A., Sutskever, I.", publication: "NIPS", year: "2012" },
        { title: "Adam: A Method for Stochastic Optimization", authors: "Kingma, D. P., Ba, J.", publication: "ICLR", year: "2015" }
      ];
      const filesToExtract = uploadedFiles.slice(0, Math.max(0, 5 - existingCount));
      const newlyExtracted = filesToExtract.map((file, idx) => {
        const template = aiMockExtracts[(existingCount + idx) % aiMockExtracts.length];
        return {
          ...template,
          fileName: file.name,
        };
      });
      newlyExtracted.forEach(paper => addResearchPaper(userTeam.id, paper));
      const nextPapers = [
        ...currentPapers,
        ...newlyExtracted.map((paper, idx) => ({ id: existingCount + idx + 1, ...paper })),
      ];
      try {
        await syncTeamProjectToServer(userTeam, {
          researchPapers: nextPapers,
          basePaper: userTeam.basePaper || null,
        });
      } catch (err) {
        console.warn('Unable to sync research papers to server:', err);
      }
      setIsExtracting(false);
      setUploadedFiles([]);
    }, 1000);
  };

  const handleClearResearchPapers = async () => {
    if (!userTeam) return;
    clearResearchPapers(userTeam.id);
    try {
      await syncTeamProjectToServer(userTeam, {
        researchPapers: [],
        basePaper: null,
      });
    } catch (err) {
      console.warn('Unable to clear research papers on server:', err);
    }
  };

  const handleSelectBasePaper = async (paperId) => {
    if (!userTeam) return;
    const selected = (userTeam.researchPapers || []).find((p) => p.id === paperId) || null;
    setBasePaper(userTeam.id, paperId);
    try {
      await syncTeamProjectToServer(userTeam, {
        researchPapers: userTeam.researchPapers || [],
        basePaper: selected,
      });
    } catch (err) {
      console.warn('Unable to save base paper on server:', err);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!userTeam || !reviewFormData.workCompleted) return;

    const studentsPresentList = Object.keys(reviewFormData.attendanceMap).filter(
      name => reviewFormData.attendanceMap[name] === 'Present'
    );

    const existingDiary = userTeam?.dbId
      ? (Array.isArray(userTeam.projectDiary) ? userTeam.projectDiary : [])
      : (data.projectDiary || []).filter(d => d.teamId === userTeam.id);

    const finalReviewNum = reviewFormData.reviewNumber?.trim() || `Review ${String(existingDiary.length + 1).padStart(2, '0')}`;
    const newEntry = {
      id: `DIARY-${Date.now()}`,
      teamId: userTeam.id,
      teamName: userTeam.name || userTeam.teamName,
      ...reviewFormData,
      reviewNumber: finalReviewNum,
      studentsPresent: studentsPresentList,
      tasksGivenList: reviewFormData.tasks.filter(t => t.task.trim() !== ''),
      status: 'Pending',
    };

    submitStudentReviewLog(userTeam.id, {
      ...reviewFormData,
      reviewNumber: finalReviewNum,
      studentsPresent: studentsPresentList,
      tasksGivenList: reviewFormData.tasks.filter(t => t.task.trim() !== '')
    });

    if (userTeam?.dbId) {
      const nextDiary = [newEntry, ...existingDiary];
      try {
        await syncTeamProjectToServer(userTeam, { projectDiary: nextDiary });
      } catch (err) {
        console.warn('Unable to sync project diary log to server:', err);
      }
    }

    setShowReviewSubmitModal(false);
    setSaveStatus('Review log submitted successfully for mentor approval!');
    setTimeout(() => setSaveStatus(''), 4000);
    setReviewFormData({
      reviewNumber: '',
      date: new Date().toISOString().split('T')[0],
      nextReviewDate: '',
      attendanceMap: {},
      workCompleted: '',
      workDemonstrated: '',
      progressPercent: 50,
      stage: 'Development',
      problemsFaced: '',
      mentorObservations: '',
      mentorFeedback: '',
      tasks: [{ task: '', student: '', deadline: '' }]
    });
  };

  const handleProgressUpdateSubmit = (e) => {
    e.preventDefault();
    if (!userTeam) return;

    submitProjectProgressUpdate(userTeam.id, {
      stage: progressUpdateForm.stage,
      progress: Number(progressUpdateForm.progress),
      notes: progressUpdateForm.notes,
      submittedBy: profile.fullName || 'Student Leader'
    });

    setShowProgressUpdateModal(false);
    setSaveStatus('Project progress update submitted for mentor approval!');
    setTimeout(() => setSaveStatus(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* ==================== A. STUDENT PROFILE TAB ==================== */}
      {/* ==================== A. STUDENT PROFILE TAB ==================== */}
      {activeTab === 'profile' && (
        <div className="w-full max-w-[1440px] mx-auto space-y-6 animate-fadeIn">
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
                    onClick={handleProfileSave}
                    className="px-4 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              )}
            </div>

            {/* Center Avatar */}
            <div className="relative mx-auto w-32 h-32 sm:w-36 sm:h-36 z-10 mt-2">
              <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden ring-4 ring-[#FF5F38]/20 bg-slate-100 mx-auto">
                <img
                  src={profile.photo || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80"}
                  alt={profile.fullName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            {/* Center Name */}
            <h1 className="text-2xl sm:text-3xl font-black text-[#111827] mt-5 relative z-10 tracking-tight">
              {profile.fullName}
            </h1>

            {/* Center Email */}
            <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 mt-1 relative z-10 font-serif">
              <Mail className="w-4 h-4 text-[#FF5F38]" />
              <span>{profile.email}</span>
            </div>

            {/* Center Badges */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student Leader</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-serif font-bold bg-slate-100 text-slate-700 border border-slate-200">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span>USN: {profile.registerNo}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{profile.department} &bull; {profile.semester}</span>
              </span>
            </div>
          </div>

          {/* Details Form / View */}
          <form onSubmit={handleProfileSave} className="space-y-6">
            <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
                <div className="w-8 h-8 rounded-xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#111827]">Academic &amp; Institutional Details</h2>
                  <p className="text-xs text-slate-500">Official university registration and enrolment information</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>Register Number / USN</span>
                    {profile.registerNoLocked && (
                      <span className="text-[10px] text-amber-700 font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Locked by Coordinator
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    disabled={profile.registerNoLocked || !isEditingProfile}
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-serif font-bold text-slate-600 cursor-not-allowed"
                    value={profileForm.registerNo}
                    onChange={(e) => setProfileForm({ ...profileForm, registerNo: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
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
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Department / Programme</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Course Name</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                    value={profileForm.course}
                    onChange={(e) => setProfileForm({ ...profileForm, course: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Semester</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                    value={profileForm.semester}
                    onChange={(e) => setProfileForm({ ...profileForm, semester: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Academic Year</label>
                  <input
                    type="text"
                    disabled={!isEditingProfile}
                    className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                    value={profileForm.academicYear}
                    onChange={(e) => setProfileForm({ ...profileForm, academicYear: e.target.value })}
                  />
                </div>
              </div>

              {isEditingProfile && (
                <div className="flex justify-end gap-3 pt-6 border-t border-[#EADBD0] mt-6">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-[#EADBD0] transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md transition"
                  >
                    Save Profile Changes
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ==================== B. STUDENT HOME DASHBOARD TAB ==================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-fadeIn">

          {/* Top Banner */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#FFDAC5] to-[#FFECD9] border border-[#FF5F38]/40 rounded-3xl p-8 sm:p-10 lg:p-12 shadow-md">
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]"></span>
                  <span className="text-[#FF5F38] text-xs sm:text-sm font-black uppercase tracking-wider">Student Portal</span>
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111827] tracking-tight leading-[1.12]">
                  Welcome back,<br />
                  <span className="text-[#FF5F38]">{profile.fullName?.split(' ')[0]}!</span>
                </h1>
                <p className="text-slate-600 font-medium text-base sm:text-lg leading-relaxed max-w-xl">
                  "Big projects start with small steps. Keep going!"
                </p>
              </div>

              <div className="hidden md:flex flex-shrink-0 relative">
                <div className="absolute inset-0 bg-[#FF5F38]/10 blur-3xl rounded-full" />
                <span className="text-[128px] lg:text-[148px] filter drop-shadow-xl relative z-10 animate-[bounce_3s_infinite]">🎓</span>
              </div>
            </div>
            {/* Decorative background elements */}
            <div className="absolute top-0 right-0 -mt-10 -mr-10 text-[180px] text-[#FF5F38]/5 transform rotate-12 blur-sm pointer-events-none">🎓</div>
            <div className="absolute bottom-10 left-1/2 w-4 h-4 rounded-full bg-[#FF5F38]/40" />
            <div className="absolute top-10 right-1/3 w-2 h-2 rounded-full bg-[#FF5F38]/60" />
            <div className="absolute bottom-20 right-1/4 w-3 h-3 justify-center items-center flex">
              <span className="text-[#FF5F38]/40 font-bold rotate-45 text-xl">+</span>
            </div>
          </div>

          {/* Semester Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">

            {/* 6th Semester Card */}
            <div className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl rounded-3xl p-7 sm:p-8 lg:p-9 min-h-[380px] lg:min-h-[430px] flex flex-col relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-7 left-7 px-3.5 py-1.5 bg-[#FF5F38]/10 text-[#FF5F38] font-black text-sm sm:text-base rounded-xl">01</div>
              <div className="flex justify-center mt-10 mb-8 relative">
                <div className="absolute inset-0 bg-yellow-400/20 blur-xl rounded-full" />
                <span className="text-[88px] lg:text-[100px] filter drop-shadow-lg relative z-10 duration-300 hover:scale-110">📚</span>
              </div>
              <div className="flex-1 space-y-2.5">
                <h3 className="text-xl sm:text-2xl font-black text-[#111827]">Capstone Project Phase 1</h3>
                <p className="text-sm sm:text-base font-bold text-slate-500">Planning & Research</p>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed min-h-[72px]">
                  Team formation, Mentor selection, Domain identification, Problem statement and 5 Research papers.
                </p>
              </div>
              <button
                onClick={() => { localStorage.setItem('targetSemester', 'Capstone Phase 1'); router.push('/student/events'); }}
                className="mt-7 pt-5 border-t border-[#EADBD0]/60 flex items-center justify-between text-[#FF5F38] font-bold text-sm sm:text-base hover:text-[#E54D26] group cursor-pointer"
              >
                Click to view tasks
                <div className="w-10 h-10 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover:bg-[#FF5F38] group-hover:text-white transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </button>
            </div>

            {/* 7th Semester Card */}
            <div className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl rounded-3xl p-7 sm:p-8 lg:p-9 min-h-[380px] lg:min-h-[430px] flex flex-col relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-7 left-7 px-3.5 py-1.5 bg-slate-100 text-slate-600 font-black text-sm sm:text-base rounded-xl">02</div>
              <div className="flex justify-center mt-10 mb-8 relative">
                <div className="absolute inset-0 bg-slate-400/10 blur-xl rounded-full" />
                <span className="text-[88px] lg:text-[100px] filter drop-shadow-lg relative z-10 duration-300 hover:scale-110">💻</span>
              </div>
              <div className="flex-1 space-y-2.5">
                <h3 className="text-xl sm:text-2xl font-black text-[#111827]">Capstone Project Phase 2</h3>
                <p className="text-sm sm:text-base font-bold text-slate-500">Development & Implementation</p>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed min-h-[72px]">
                  Architecture design, Model training/API development, System integration and Mid-term demo.
                </p>
              </div>
              <button
                onClick={() => { localStorage.setItem('targetSemester', 'Capstone Phase 2'); router.push('/student/events'); }}
                className="mt-7 pt-5 border-t border-[#EADBD0]/60 flex items-center justify-between text-[#FF5F38] font-bold text-sm sm:text-base hover:text-[#E54D26] group opacity-90 hover:opacity-100 cursor-pointer"
              >
                Click to view tasks
                <div className="w-10 h-10 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover:bg-[#FF5F38] group-hover:text-white transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </button>
            </div>

            {/* 8th Semester Card */}
            <div className="bg-white border-2 border-transparent hover:border-[#FF5F38] shadow-sm hover:shadow-xl rounded-3xl p-7 sm:p-8 lg:p-9 min-h-[380px] lg:min-h-[430px] flex flex-col relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
              <div className="absolute top-7 left-7 px-3.5 py-1.5 bg-slate-100 text-slate-600 font-black text-sm sm:text-base rounded-xl">03</div>
              <div className="flex justify-center mt-10 mb-8 relative">
                <div className="absolute inset-0 bg-[#FF5F38]/10 blur-xl rounded-full" />
                <span className="text-[88px] lg:text-[100px] filter drop-shadow-lg relative z-10 duration-300 hover:scale-110">🚀</span>
              </div>
              <div className="flex-1 space-y-2.5">
                <h3 className="text-xl sm:text-2xl font-black text-[#111827]">Capstone Project Phase 3</h3>
                <p className="text-sm sm:text-base font-bold text-slate-500">Final Project & Completion</p>
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed min-h-[72px]">
                  Performance benchmarking, Final viva presentation, Thesis submission and Publication.
                </p>
              </div>
              <button
                onClick={() => { localStorage.setItem('targetSemester', 'Capstone Phase 3'); router.push('/student/events'); }}
                className="mt-7 pt-5 border-t border-[#EADBD0]/60 flex items-center justify-between text-[#FF5F38] font-bold text-sm sm:text-base hover:text-[#E54D26] group opacity-90 hover:opacity-100 cursor-pointer"
              >
                Click to view tasks
                <div className="w-10 h-10 rounded-full bg-[#FF5F38]/10 flex items-center justify-center group-hover:bg-[#FF5F38] group-hover:text-white transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==================== C. EVENTS / SEMESTER PAGE ==================== */}
      {activeTab === 'semester' && (
        <div className="space-y-6">

          {/* Semester Selector Tabs */}
          {(activeSection === 'all' || activeSection === 'progress') && (
            <div className="flex items-center justify-center gap-3 bg-white p-2 rounded-2xl border border-[#EADBD0] max-w-3xl mx-auto shadow-sm">
              {['Capstone Phase 1', 'Capstone Phase 2', 'Capstone Phase 3'].map((sem) => {
                const isActive = selectedSemester === sem;
                return (
                  <button
                    key={sem}
                    onClick={() => setSelectedSemester(sem)}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${isActive
                      ? 'bg-[#FF5F38] text-white shadow-md shadow-[#FF5F38]/20 scale-[1.02]'
                      : 'text-slate-600 hover:text-[#111827] hover:bg-slate-100'
                      }`}
                  >
                    {sem === 'Capstone Phase 1' && '🟢 Capstone Phase 1'}
                    {sem === 'Capstone Phase 2' && '🟡 Capstone Phase 2'}
                    {sem === 'Capstone Phase 3' && '🔵 Capstone Phase 3'}
                  </button>
                );
              })}
            </div>
          )}

          {/* 6th Semester Detailed Module */}
          {selectedSemester === 'Capstone Phase 1' ? (
            <div className="space-y-6">

              {/* Progress Tracker Card */}
              {(activeSection === 'all' || activeSection === 'progress') && (
                <div className="bg-white border border-[#EADBD0] shadow-sm p-6 sm:p-8 rounded-3xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-[#111827] flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#FF5F38]" />
                        📊 Capstone Phase 1 Progress Tracker
                      </h2>
                      <p className="text-sm text-slate-600 mt-0.5">Track real-time completion of your 5-step project setup</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-black text-[#E85C00] bg-[#FFF2DE] px-3.5 py-1 rounded-xl">{progressPercentage}%</span>
                    </div>
                  </div>

                  <div className="w-full bg-[#E9EDF3] h-3 rounded-full overflow-hidden border border-slate-200/80 mb-4">
                    <div
                      className="bg-gradient-to-r from-[#FF8C00] to-[#FE8B01] h-full transition-all duration-500 rounded-full"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-2 text-center text-xs">
                    {steps.map(s => (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-2xl border transition-all ${s.isDone
                          ? 'bg-[#E9F5F3] border-[#CBEAE2] text-[#111827] font-bold'
                          : 'bg-[#FEF2E2] border-[#FBE0BF] text-[#111827]'
                          }`}
                      >
                        <div className="text-[10px] text-slate-500 font-medium">Step {s.id}</div>
                        <div className="text-[11px] truncate mt-0.5 font-bold text-[#111827]">{s.title}</div>
                        <div className={`text-xs mt-1 inline-block px-2.5 py-0.5 rounded-full font-bold ${s.isDone
                          ? 'bg-[#D3F3E5] text-[#025948]'
                          : 'bg-[#FFE6C7] text-[#C64A02]'
                          }`}>{s.isDone ? '✓ Done' : '⏳ Pending'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step-by-Step Module */}
              <div className="space-y-4">
                {isSemesterCompleted ? (
                  <div className="p-8 rounded-[24px] border border-[#EADBD0] bg-white shadow-lg space-y-6 animate-fade-in relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-[#FF5F38]"></div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#EADBD0] pb-4 gap-4">
                      <h2 className="text-xl font-black text-[#111827] flex items-center gap-2">
                        <CheckCircle2 className="w-6 h-6 text-[#FF5F38]" /> Final Submitted Details Summary
                      </h2>
                      <button onClick={() => setIsSemesterCompleted(false)} className="px-5 py-2.5 bg-[#FFF8F4] hover:bg-[#FADCC7] border border-[#FADCC7] text-[#D94625] text-xs font-bold rounded-xl transition-all cursor-pointer">
                        Edit Details
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                        <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Team & Mentor</h3>
                        <p className="text-sm font-semibold text-[#111827] mb-1"><span className="text-slate-500 font-medium">Team ID:</span> {displayTeamId(userTeam)}</p>
                        <p className="text-sm font-semibold text-[#111827] mb-1"><span className="text-slate-500 font-medium">Name:</span> {userTeam?.name}</p>
                        <p className="text-sm font-semibold text-[#111827] mt-3 pt-3 border-t border-[#EADBD0]"><span className="text-slate-500 font-medium">Mentor:</span> {userTeam?.mentorName || "Pending Setup"}</p>
                      </div>
                      <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                        <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Domain & Topic</h3>
                        <p className="text-sm font-semibold text-[#111827] mb-1"><span className="text-slate-500 font-medium">Domain:</span> {userTeam?.domain || "Not Selected"}</p>
                        <p className="text-sm font-semibold text-[#111827] mt-2 leading-relaxed"><span className="text-slate-500 font-medium">Topic:</span> {userTeam?.projectTitle || "Not Selected"}</p>
                      </div>
                    </div>
                    <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0]">
                      <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Members ({userTeam?.members?.length || 0})</h3>
                      <div className="flex flex-wrap gap-2">
                        {userTeam?.members?.map((m, idx) => (
                          <div key={idx} className="bg-white border border-[#EADBD0] text-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs shadow-2xs">
                            <span className="font-bold text-[#111827]">{m.name}</span>
                            <span className="text-[11px] font-serif text-slate-500 font-semibold">({m.regNo || m.rollNumber || "Student"})</span>
                            <span className="text-[11px] font-serif text-[#FF5F38] font-bold flex items-center gap-1 border-l border-slate-200 pl-2">
                              <Phone className="w-3 h-3 text-[#FF5F38]" />
                              {m.phoneNumber || m.phone || "+91 97410 65839"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-[#FAF2EC] p-5 rounded-2xl border border-[#EADBD0] md:col-span-2">
                      <h3 className="text-xs font-bold text-[#FF5F38] mb-3 uppercase tracking-wider">Literature Survey ({userTeam?.researchPapers?.length || 0} Papers)</h3>
                      {userTeam?.researchPapers?.length > 0 ? (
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
                              {userTeam?.researchPapers?.map((p, idx) => (
                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-2.5 px-3 font-serif font-bold text-[#FF5F38]">{idx + 1}</td>
                                  <td className="py-2.5 px-3 font-semibold text-[#111827]">{p.title}</td>
                                  <td className="py-2.5 px-3 text-slate-700">{p.authors}</td>
                                  <td className="py-2.5 px-3 text-slate-500">{p.publication}</td>
                                  <td className="py-2.5 px-3 font-serif text-slate-600">{p.year}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 font-medium italic">No research papers added.</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>

                {/* STEP 1 & 2 */}
                {(activeSection === 'all' || activeSection === 'team') && (
                <div className="p-6 rounded-3xl border border-[#EADBD0] bg-white shadow-md space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-[#FF5F38] flex items-center justify-center font-bold text-xs">
                        1 & 2
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[#111827]">Step 1 & 2: Create Team & Add Team Members 🤝</h3>
                        <p className="text-sm text-slate-500">Team leader initiates team and sends email invitations</p>
                      </div>
                    </div>
                    {userTeam && (
                      <span className={`badge ${userTeam.status === 'Approved' ? 'badge-success' : 'badge-warning'}`}>
                        {userTeam.status}
                      </span>
                    )}
                  </div>


                  {teamActionStatus && (
                    <div
                      className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 border ${
                        teamActionStatus.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : teamActionStatus.type === 'error'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      <span>{teamActionStatus.message}</span>
                      <button
                        type="button"
                        onClick={() => setTeamActionStatus(null)}
                        className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
                        aria-label="Dismiss status message"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                    {!userTeam ? (
                      <div className="space-y-4 pt-2">
                        {(dbIncomingInvitations.length > 0 || pendingInvitations.length > 0) && (
                          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                            <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
                              <Mail className="w-4 h-4 text-amber-600" />
                              Pending Team Invitations ({dbIncomingInvitations.length + pendingInvitations.length})
                            </div>
                            <p className="text-xs text-slate-600">
                              You have been invited to join the following team(s). Accept an invitation below, enter a join code, or create your own team.
                            </p>
                            <div className="space-y-2">
                              {dbIncomingInvitations.map((inv) => {
                                const isHighlighted = highlightedInviteId === inv.id;
                                return (
                                <div
                                  key={`db-${inv.id}`}
                                  className={`bg-white p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs transition-all ${
                                    isHighlighted ? 'border-[#FF5F38] ring-2 ring-[#FF5F38]/30 bg-orange-50/40' : 'border-amber-200'
                                  }`}
                                >
                                  <div>
                                    {isHighlighted && (
                                      <div className="text-[11px] font-bold text-[#FF5F38] uppercase tracking-wider mb-0.5">
                                        {deepLinkDecision === 'reject'
                                          ? 'Confirm Declining Team Invitation'
                                          : 'Opened from Invitation Email — Respond Below'}
                                      </div>
                                    )}
                                    <div className="text-sm font-bold text-[#111827] font-serif">{inv.teamName}</div>
                                    <div className="text-xs text-slate-500">Invited by: {inv.senderName} ({inv.senderEmail})</div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={Boolean(respondingInviteId)}
                                      onClick={() => handleRespondDbInvitation(inv.id, 'Accepted')}
                                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      <Check className="w-3.5 h-3.5" /> {respondingInviteId === inv.id ? 'Processing...' : 'Accept'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={Boolean(respondingInviteId)}
                                      onClick={() => handleRespondDbInvitation(inv.id, 'Rejected')}
                                      className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60 text-slate-600 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              );})}
                              {pendingInvitations.map(invTeam => (
                                <div key={invTeam.id} className="bg-white p-3 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                                  <div>
                                    <div className="text-xs font-serif font-bold text-[#FF5F38]">{invTeam.name || invTeam.id}</div>
                                    <div className="text-sm font-bold text-[#111827] font-serif">{invTeam.id}</div>
                                    <div className="text-xs text-slate-500">Leader: {getTeamLeaderName(invTeam)}</div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => respondToInvitation(invTeam.id, profile.email, 'Accepted')}
                                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" /> Accept
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => respondToInvitation(invTeam.id, profile.email, 'Rejected')}
                                      className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Create new team as leader */}
                          <div className="p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] flex flex-col justify-between space-y-3">
                            <div>
                              <h4 className="text-sm font-bold text-[#111827]">Register Project Team (Create as Leader)</h4>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Start a new project team as Team Leader. Click below to create your team and get your Team ID automatically.
                              </p>
                            </div>
                            <form onSubmit={handleCreateTeamSubmit} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="px-3.5 py-2.5 bg-white border border-[#EADBD0] rounded-xl text-xs font-semibold text-slate-600 flex items-center gap-2">
                                <Hash className="w-3.5 h-3.5 text-[#FF5F38] shrink-0" />
                                <span>
                                  Auto ID: <span className="font-mono font-bold text-[#111827]">{getNextTeamSequenceInfo(data.teams).formattedId}</span>
                                  <span className="text-slate-400 ml-1">→ /MEN after mentor</span>
                                </span>
                              </div>
                              <button
                                type="submit"
                                disabled={isCreatingTeam}
                                className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md transition-all cursor-pointer whitespace-nowrap"
                              >
                                {isCreatingTeam ? 'Creating Team...' : 'Create Team'}
                              </button>
                            </form>
                          </div>

                          {/* Join existing team with unique code */}
                          <div className="p-5 rounded-2xl bg-[#F4FBF8] border border-emerald-200 space-y-3">
                            <div className="flex items-start gap-2.5">
                              <div className="p-2 rounded-xl bg-emerald-100 text-[#0B2E26] shrink-0">
                                <KeyRound className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-[#111827]">Join Team with Unique Code</h4>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Have a join code from your team leader? Enter it below to join their project team immediately.
                                </p>
                              </div>
                            </div>
                            <form onSubmit={handleJoinByCodeSubmit} className="flex flex-col sm:flex-row gap-2.5">
                              <input
                                type="text"
                                placeholder="Enter Team Code (e.g. PH-7K9M2Q)"
                                className="flex-1 px-4 py-2.5 bg-white border border-emerald-200 rounded-xl text-sm font-bold tracking-wider uppercase focus:outline-none focus:border-[#0B2E26] focus:ring-1 focus:ring-[#0B2E26] transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:normal-case"
                                value={joinCodeInput}
                                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                                required
                              />
                              <button
                                type="submit"
                                disabled={isJoiningByCode}
                                className="px-5 py-2.5 bg-[#0B2E26] hover:bg-[#071f1a] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md transition-all cursor-pointer whitespace-nowrap"
                              >
                                {isJoiningByCode ? 'Joining...' : 'Join Team'}
                              </button>
                            </form>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF2EC] border border-[#EADBD0] space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="text-sm text-slate-500 font-semibold uppercase tracking-wider">Project Team</div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-lg sm:text-xl font-black text-[#111827] font-serif">{displayTeamId(userTeam)}</span>
                                {userTeam.mentorStatus !== 'Accepted' && (
                                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                    Mentor 3-letter code added after mentor assignment
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-slate-500">Leader: {getTeamLeaderName(userTeam)}</div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              {userTeam.joinCode && (
                                <div className="flex items-center gap-2 bg-white border border-[#EADBD0] px-3.5 py-2 rounded-xl shadow-xs">
                                  <KeyRound className="w-4 h-4 text-[#FF5F38]" />
                                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Code:</span>
                                  <span className="text-sm font-black tracking-widest text-[#0B2E26] font-mono">{userTeam.joinCode}</span>
                                </div>
                              )}
                              {isTeamLeader && (
                                !confirmDeleteTeam ? (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTeam(true)}
                                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                                    title="Delete this team"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Delete Team
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl">
                                    <span className="text-[11px] font-bold text-rose-800 px-1">Delete {displayTeamId(userTeam)}?</span>
                                    <button
                                      type="button"
                                      onClick={handleDeleteTeam}
                                      disabled={isDeletingTeam}
                                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                                    >
                                      {isDeletingTeam ? 'Deleting...' : 'Confirm'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTeam(false)}
                                      disabled={isDeletingTeam}
                                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                            {/* Option 1: Send Invite via Email */}
                            <div className="p-4 rounded-xl bg-white border border-[#EADBD0] space-y-2.5">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                                <Mail className="w-4 h-4 text-[#FF5F38]" />
                                Option 1: Send Invite via Email
                              </div>
                              <p className="text-xs text-slate-500">
                                Sends an in-app notification & email invitation to your teammate&apos;s university email.
                              </p>
                              <form onSubmit={handleInviteSubmit} className="flex items-center gap-2.5">
                                <input
                                  type="email"
                                  placeholder="teammate@university.edu"
                                  className="flex-1 min-w-0 px-4 py-2.5 bg-[#FAF2EC]/60 border border-[#EADBD0] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#FF5F38] placeholder-slate-400"
                                  value={inviteEmail}
                                  onChange={(e) => setInviteEmail(e.target.value)}
                                  required
                                />
                                <button
                                  type="submit"
                                  disabled={isInviting}
                                  className="px-5 py-2.5 bg-[#0B2E26] hover:bg-[#071f1a] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                                >
                                  <Send className="w-4 h-4" /> {isInviting ? 'Sending...' : 'Send Invite'}
                                </button>
                              </form>
                            </div>

                            {/* Option 2: Share Unique Team Join Code */}
                            <div className="p-4 rounded-xl bg-white border border-[#EADBD0] space-y-2.5">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                                <KeyRound className="w-4 h-4 text-[#0B2E26]" />
                                Option 2: Share Unique Team Code
                              </div>
                              <p className="text-xs text-slate-500">
                                Share this code directly with teammates — they can enter it in their Student Portal to join instantly.
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="flex-1 min-w-[130px] px-3 py-2.5 rounded-xl bg-[#F4FBF8] border border-emerald-200 font-mono text-sm font-black tracking-widest text-[#0B2E26] text-center">
                                  {userTeam.joinCode || 'NO-CODE'}
                                </div>
                                <button
                                  type="button"
                                  onClick={handleCopyJoinCode}
                                  disabled={!userTeam.joinCode}
                                  className="px-3.5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  {copiedCode ? 'Copied!' : 'Copy Code'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm border-collapse">
                            <thead>
                              <tr className="border-b border-[#EADBD0] text-slate-500">
                                <th className="py-2.5 px-3">Student Name</th>
                                <th className="py-2.5 px-3">Email Address</th>
                                <th className="py-2.5 px-3">Mobile Number</th>
                                <th className="py-2.5 px-3">Register No</th>
                                <th className="py-2.5 px-3">Role</th>
                                <th className="py-2.5 px-3">Invitation Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {userTeam.members.map((m, idx) => (
                                <tr key={idx}>
                                  <td className="py-3 px-3 font-bold text-[#111827]">{m.name}</td>
                                  <td className="py-3 px-3 text-slate-600">{m.email}</td>
                                  <td className="py-3 px-3 font-serif text-slate-700 font-semibold">
                                    <div className="flex items-center gap-1.5">
                                      <Phone className="w-3.5 h-3.5 text-[#FF5F38]" />
                                      <span>{m.phoneNumber || m.phone || "+91 97410 65839"}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 font-serif text-slate-500">{m.regNo || m.rollNumber || "—"}</td>
                                  <td className="py-3 px-3 font-semibold text-[#FF5F38]">{m.role}</td>
                                  <td className="py-3 px-3">
                                    <span className="badge badge-success font-serif text-sm">Accepted ✅</span>
                                  </td>
                                </tr>
                              ))}

                        {userTeam.invitations?.map((inv, idx) => (
                          <tr key={idx} className="bg-amber-50/50">
                            <td className="py-3 px-3 text-slate-500">{inv.receiverName || 'Invited Member'}</td>
                            <td className="py-3 px-3 text-amber-800 font-serif">{inv.email || inv.receiverEmail}</td>
                            <td className="py-3 px-3 text-slate-400">—</td>
                            <td className="py-3 px-3 text-slate-400">{inv.receiverRoll || 'Pending'}</td>
                            <td className="py-3 px-3 text-slate-500">Member</td>
                            <td className="py-3 px-3 flex items-center gap-2">
                              <span className="badge badge-warning text-sm">Pending Invite ⏳</span>
                              <button
                                type="button"
                                onClick={() => respondToInvitation(userTeam.id, inv.email || inv.receiverEmail, 'Accepted')}
                                className="p-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                title="Simulate Accept"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => respondToInvitation(userTeam.id, inv.email || inv.receiverEmail, 'Rejected')}
                                className="p-1 rounded bg-rose-100 text-rose-700 hover:bg-rose-200"
                                title="Simulate Reject"
                              >
                                <X className="w-3 h-3" />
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
      )}

      {/* STEP 3 */}
      {(activeSection === 'all' || activeSection === 'mentor') && (
        <div className="p-6 rounded-3xl border border-[#EADBD0] bg-white shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADBD0] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                3
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#111827]">Step 3: Select Faculty Mentor 👨‍🏫</h3>
                <p className="text-sm text-slate-500">
                  Choose your faculty mentor from the dropdown to send a supervision request.
                </p>
              </div>
            </div>

            {userTeam?.mentorStatus === 'Accepted' ? (
              <span className="self-start sm:self-auto bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shrink-0">
                <Check className="w-4 h-4" /> Mentor Accepted
              </span>
            ) : userTeam?.mentorStatus === 'Pending' ? (
              <span className="self-start sm:self-auto bg-amber-100 text-amber-800 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shrink-0">
                <Clock className="w-4 h-4" /> Request Pending
              </span>
            ) : null}
          </div>

          {userTeam?.mentorName && (
            <div className="px-4 py-3 bg-[#FAF2EC] rounded-2xl border border-[#EADBD0] text-sm flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-600">Selected Mentor:</span>
                <span className="font-extrabold text-[#111827]">{userTeam.mentorName}</span>
                {userTeam.mentorEmail && (
                  <span className="text-slate-500 text-xs sm:text-sm">({userTeam.mentorEmail})</span>
                )}
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-lg ${
                  userTeam.mentorStatus === 'Accepted'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {userTeam.mentorStatus || 'Pending'}
              </span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setIsMentorDropdownOpen(false);
              handleSelectMentorSubmit();
            }}
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1" ref={mentorDropdownRef}>
                <input
                  type="text"
                  placeholder={staffMentors.length > 0 ? 'Select faculty mentor or enter email...' : 'Enter mentor name or email (e.g. kalyanivilas990@gcu.edu.in)'}
                  value={mentorInputText}
                  onFocus={() => {
                    if (staffMentors.length > 0) setIsMentorDropdownOpen(true);
                  }}
                  onClick={() => {
                    if (staffMentors.length > 0) setIsMentorDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setMentorInputText(e.target.value);
                    if (mentorRequestError) setMentorRequestError('');
                    if (staffMentors.length > 0) setIsMentorDropdownOpen(true);
                  }}
                  className={`w-full px-4 py-3 ${staffMentors.length > 0 ? 'pr-10' : ''} bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/20 transition-all`}
                />

                {staffMentors.length > 0 && (
                  <button
                    type="button"
                    aria-label="Toggle faculty mentor list"
                    onClick={() => setIsMentorDropdownOpen((prev) => !prev)}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-500 hover:text-[#111827] cursor-pointer"
                  >
                    <ChevronRight className={`w-4 h-4 transition-transform ${isMentorDropdownOpen ? '-rotate-90' : 'rotate-90'}`} />
                  </button>
                )}

                {isMentorDropdownOpen && staffMentors.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-[#EADBD0] rounded-2xl shadow-xl z-30 py-1.5 max-h-60 overflow-y-auto">
                    {(() => {
                      const typed = mentorInputText.trim().toLowerCase();
                      const matchesExactMentor = staffMentors.some(
                        (m) =>
                          (m.email && m.email.toLowerCase() === typed) ||
                          (m.name && m.name.toLowerCase() === typed)
                      );
                      const filtered =
                        !typed || matchesExactMentor
                          ? staffMentors
                          : staffMentors.filter(
                              (m) =>
                                (m.name && m.name.toLowerCase().includes(typed)) ||
                                (m.email && m.email.toLowerCase().includes(typed))
                            );
                      const listToRender = filtered.length > 0 ? filtered : staffMentors;

                      return listToRender.map((m) => {
                        const maxLimit = m.maxProjects || 5;
                        const activeCount = m.activeProjectsCount || 0;
                        const isFull = activeCount >= maxLimit;
                        const isSelected = Boolean(typed && m.email && m.email.toLowerCase() === typed);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={isFull}
                            onClick={() => {
                              setMentorInputText(m.email || m.name);
                              setIsMentorDropdownOpen(false);
                              setMentorRequestError('');
                            }}
                            className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                              isFull
                                ? 'text-slate-400 bg-slate-50/60 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#FAF2EC] text-[#111827] cursor-pointer'
                                : 'hover:bg-[#FAF2EC]/70 text-[#111827] cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-bold truncate">{m.name}</div>
                              {m.email && (
                                <div className="text-xs text-slate-500 truncate">{m.email}</div>
                              )}
                            </div>
                            <span
                              className={`text-xs font-mono font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                                isFull
                                  ? 'bg-rose-100 text-rose-700'
                                  : isSelected
                                  ? 'bg-[#FF5F38]/15 text-[#FF5F38]'
                                  : 'bg-[#FAF2EC] text-slate-600'
                              }`}
                            >
                              {isFull ? `Full ${activeCount}/${maxLimit}` : `${activeCount}/${maxLimit} teams`}
                            </span>
                          </button>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSendingMentorReq}
                className="px-6 py-3 bg-[#0B2E26] hover:bg-[#071f1a] disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-sm"
              >
                {isSendingMentorReq ? 'Sending Request...' : 'Send Request'}
              </button>
            </div>
          </form>

          {mentorRequestError && (
            <p className="text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl">
              {mentorRequestError}
            </p>
          )}

          {mentorRequestStatus && (
            <p className="text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl animate-in fade-in">
              ✓ {mentorRequestStatus}
            </p>
          )}
        </div>
      )}

      {/* STEP 4 & 5 */}
      {(activeSection === 'all' || activeSection === 'domain') && (
        <div className="p-6 rounded-3xl border border-[#EADBD0] bg-white shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">
                4
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#111827]">Step 4: Domain Selection 💡</h3>
              </div>
            </div>
          </div>

          <form onSubmit={handleDomainTopicSubmit} className="space-y-5 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="text-sm sm:text-base font-bold text-[#111827] mb-2 block tracking-tight">Project Domain</label>
                <select
                  className="w-full px-4 py-3.5 bg-[#FCFAF8] border border-[#FADCC7] rounded-2xl text-base font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-4 focus:ring-[#FF5F38]/10 shadow-sm hover:border-[#FADCC7] transition-all cursor-pointer"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                >
                  <option value="Artificial Intelligence">Artificial Intelligence</option>
                  <option value="Machine Learning">Machine Learning</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Cybersecurity">Cybersecurity</option>
                  <option value="IoT">IoT (Internet of Things)</option>
                  <option value="Cloud Computing">Cloud Computing</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Others">Others</option>
                </select>
                {domain === 'Others' && (
                  <input
                    type="text"
                    placeholder="Type your custom domain..."
                    className="w-full px-4 py-3.5 mt-3 bg-[#FCFAF8] border border-[#FADCC7] rounded-2xl text-base font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-4 focus:ring-[#FF5F38]/10 shadow-sm hover:border-[#FADCC7] transition-all"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    required
                  />
                )}
              </div>

              <div>
                <label className="text-sm sm:text-base font-bold text-[#111827] mb-2 block tracking-tight">Proposed Project Title</label>
                <input
                  type="text"
                  className="w-full px-4 py-3.5 bg-[#FCFAF8] border border-[#FADCC7] rounded-2xl text-base font-semibold text-[#111827] focus:outline-none focus:border-[#FF5F38] focus:ring-4 focus:ring-[#FF5F38]/10 shadow-sm hover:border-[#FADCC7] transition-all placeholder-slate-400"
                  placeholder="e.g. Intelligent Auto-Scaler"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  required
                />
              </div>
            </div>



            <div className="flex items-center justify-end gap-4 pt-3">
              {saveStatus === 'success' && <span className="text-[13px] font-bold text-emerald-600 animate-pulse">✓ Saved Successfully!</span>}
              {saveStatus === 'error' && <span className="text-[13px] font-bold text-rose-500">Error: Create a Team first!</span>}
              <button type="button" onClick={handleDomainTopicSubmit} className="px-8 py-4 bg-[#FF5F38] hover:bg-[#E54D26] hover:-translate-y-0.5 hover:shadow-lg text-white font-black text-[15px] tracking-wide rounded-2xl shadow-md transition-all flex items-center gap-2.5 cursor-pointer">
                <Save className="w-5 h-5" />
                Save Domain & Topic Details
              </button>
            </div>
          </form>
        </div>
      )}

      {/* STEP 6 */}
      {(activeSection === 'all' || activeSection === 'papers') && (
        <div className="p-6 rounded-3xl border border-[#EADBD0] bg-white shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-[#EADBD0] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                5
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#111827]">Step 5: Research Paper Literature Survey 📚</h3>
                <p className="text-sm text-slate-500">Upload 1 or more PDFs at a time and extract details anytime (up to 5 total)</p>
              </div>
            </div>

            <span className="badge badge-primary font-serif">
              {userTeam?.researchPapers?.length || 0} / 5 Papers Added
            </span>
          </div>

          {(userTeam?.researchPapers?.length || 0) < 5 ? (
            <div className="p-6 rounded-[24px] bg-[#FFF8F4] border border-[#FADCC7]/60 shadow-sm mt-4">
              <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-[#FADCC7] rounded-2xl bg-white hover:bg-slate-50 transition-all cursor-pointer relative">
                <input
                  type="file"
                  multiple
                  accept="application/pdf"
                  onChange={handleUploadFile}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="w-12 h-12 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mb-3">
                  <FileText className="w-6 h-6" />
                </div>
                <h4 className="text-[15px] font-black text-[#D94625] uppercase tracking-wide">
                  Upload Research Papers
                </h4>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  Drag and drop or click to upload PDFs ({Math.max(0, 5 - (userTeam?.researchPapers?.length || 0))} remaining)
                </p>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="mt-5 space-y-3">
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-white border border-[#FADCC7] rounded-xl shadow-sm">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-700 truncate max-w-[200px] sm:max-w-md">{file.name}</span>
                      </div>
                      <button onClick={() => removeUploadedFile(idx)} className="text-rose-400 hover:text-rose-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-5">
                <button
                  onClick={handleExtractDetails}
                  disabled={uploadedFiles.length === 0 || isExtracting}
                  className="px-8 py-3.5 bg-[#FF5F38] disabled:bg-[#FADCC7] disabled:cursor-not-allowed hover:bg-[#E54D26] text-white font-black text-[14px] tracking-wide rounded-2xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {isExtracting ? (
                    <>
                      <Sparkles className="w-5 h-5 animate-pulse" />
                      Extracting AI Details...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Extract Details
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 px-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm mt-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="font-black text-sm text-emerald-900 tracking-wide uppercase">Literature Survey Completed</p>
                  <p className="text-[13px] font-medium text-emerald-700 mt-0.5">All 5 research papers extracted successfully.</p>
                </div>
              </div>
              <button
                onClick={handleClearResearchPapers}
                className="px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-[13px] rounded-xl transition-colors shrink-0"
              >
                Clear Papers
              </button>
            </div>
          )}

          {userTeam?.researchPapers?.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse mt-4">
                <thead>
                  <tr className="border-b border-[#EADBD0] text-slate-500">
                    <th className="py-2 px-2">No.</th>
                    <th className="py-2 px-3">Paper Title</th>
                    <th className="py-2 px-3">Author(s)</th>
                    <th className="py-2 px-3">Publication / Journal</th>
                    <th className="py-2 px-2">Year</th>
                    <th className="py-2 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userTeam?.researchPapers?.map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-2 font-serif font-bold text-[#FF5F38]">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-[#111827]">{p.title}</td>
                      <td className="py-2 px-3 text-slate-700">{p.authors}</td>
                      <td className="py-2 px-3 text-slate-500">{p.publication}</td>
                      <td className="py-2 px-2 font-serif text-slate-600">{p.year}</td>
                      <td className="py-2 px-2 text-right">
                        {userTeam.basePaper?.id === p.id ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 font-bold text-xs rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Base Paper
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSelectBasePaper(p.id)}
                            className="px-3 py-1 bg-slate-100 hover:bg-[#FF5F38] text-slate-600 hover:text-white font-bold text-xs rounded-full transition-colors"
                          >
                            Select
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

      {/* Final Submit Button */}
      {userTeam && (
        <div className="flex justify-end pt-4 mt-8 pb-4">
          <button
            onClick={() => setIsSemesterCompleted(true)}
            className="px-8 py-3.5 bg-[#0B2E26] hover:bg-[#071f1a] text-white font-black text-sm tracking-wide rounded-full shadow-lg hover:shadow-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            Complete & Submit Details
          </button>
        </div>
      )}
    </>
  )
}

{/* MARKS DISPLAY */ }
{
  (activeSection === 'all' || activeSection === 'reports') && (
    <ProjectEvaluationCards
      phaseKey="phase1"
      title="Capstone Phase 1 Evaluation"
      badgeLabel="Review 1 & Review 2 • 250 Marks"
      userTeam={userTeam}
    />
  )
}


{/* SEMESTER COMPLETE BUTTON */ }
{
  activeSection === 'all' && progressPercentage === 100 && (
    <div className="p-6 mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <h3 className="text-lg font-bold text-emerald-800">Ready to Submit?</h3>
        <p className="text-xs text-emerald-600">You have completed all requirements for Capstone Phase 1.</p>
      </div>
      {!isSemesterCompleted ? (
        <button
          type="button"
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
          onClick={() => setIsSemesterCompleted(true)}
        >
          <CheckCircle2 className="w-5 h-5" /> Complete Phase 1 Submission
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="px-6 py-3 bg-emerald-700/80 text-white/90 font-black text-sm rounded-xl transition-all flex items-center gap-2 cursor-default shadow-inner"
        >
          <CheckCircle2 className="w-5 h-5" /> Completed Successfully
        </button>
      )}
    </div>
  )
}

{/* MARKS DISPLAY */ }

              </div >
            </div >
          ) : selectedSemester === 'Capstone Phase 2' ? (
  <SeventhSemesterReview userTeam={userTeam} />
) : selectedSemester === 'Capstone Phase 3' ? (
  <EighthSemesterReview userTeam={userTeam} />
) : (
  <div className="bg-white border border-[#EADBD0] shadow-sm p-12 text-center rounded-3xl border border-[#EADBD0] bg-white text-slate-500">
    <Clock className="w-12 h-12 mx-auto mb-3 text-[#FF5F38] opacity-50" />
    <h3 className="text-lg font-bold text-[#111827] mb-1">{selectedSemester} Upcoming</h3>
    <p className="text-xs text-slate-500 max-w-md mx-auto">
      Tasks for {selectedSemester} will unlock automatically upon completion of Capstone Phase 1 work.
    </p>
  </div>
)}

        </div >
      )}

{/* ==================== C. PROJECT REVIEWS TAB ==================== */ }
{
  activeTab === 'reviews' && (
    <div className="space-y-6 animate-fadeIn">
      {/* Subtle Banner */}
      <div className="relative overflow-hidden p-7 sm:p-9 rounded-3xl bg-gradient-to-r from-[#FFDAC5] via-[#FFF3EB] to-[#FFECD9] border border-[#FF5F38]/30 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#FF5F38] text-white flex items-center justify-center font-black shrink-0 shadow-md shadow-[#FF5F38]/20">
            <FileText className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F38]"></span>
              <span className="text-[#FF5F38] text-xs font-black uppercase tracking-wider">Project Records</span>
            </div>
            <h3 className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">Project Review Logs</h3>
            <p className="text-sm sm:text-base text-slate-600 font-medium mt-1.5 max-w-xl leading-relaxed">
              Submit detailed progress reports to your mentor and maintain an official tracking history.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {userTeam && (
            <>
              <button
                onClick={() => {
                  setProgressUpdateForm({
                    stage: userTeam.currentStage || 'Development',
                    progress: userTeam.progress || 50,
                    notes: ''
                  });
                  setShowProgressUpdateModal(true);
                }}
                className="px-6 py-3.5 bg-[#0B2E26] hover:bg-[#071f1a] text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Target className="w-4 h-4 text-[#FF5F38]" />
                <span>Update Stage & Progress</span>
              </button>

              <button
                onClick={() => setShowReviewSubmitModal(true)}
                className="px-6 py-3.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-sm rounded-2xl shadow-lg shadow-[#FF5F38]/25 transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                + Submit Review Log
              </button>
            </>
          )}
        </div>
      </div>

      {/* Pending Progress Notification Banner */}
      {userTeam?.pendingProgressUpdate?.status === 'Pending' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-3 text-xs font-bold text-amber-900">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
            <span>
              Stage & Progress update to <strong>"{userTeam.pendingProgressUpdate.stage} ({userTeam.pendingProgressUpdate.progress}%)"</strong> submitted — Awaiting faculty mentor evaluation and approval.
            </span>
          </div>
          <span className="font-serif text-[11px] text-amber-700 font-normal">
            Submitted {userTeam.pendingProgressUpdate.submittedAt}
          </span>
        </div>
      )}

      {/* List of Previous Submissions */}
      <div className="bg-white p-6 sm:p-8 rounded-[24px] border border-[#EADBD0] shadow-sm min-h-[50vh] flex flex-col">
        <h4 className="text-lg font-black text-[#111827] mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EADBD0]/60">
          <span>Your Submitted Reviews</span>
          {userTeam && (
            <span className="text-xs font-serif font-bold bg-[#FAF2EC] px-3 py-1 rounded-xl text-[#FF5F38] border border-[#EADBD0] w-fit">
              {displayTeamId(userTeam)}
            </span>
          )}
        </h4>
        {!userTeam ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 opacity-60 pb-10">
            <FileText className="w-16 h-16 mb-4" />
            <p className="font-bold">You must be in a team to submit reviews.</p>
          </div>
        ) : studentTeamDiary.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 opacity-80 pb-10 mt-8 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 p-10">
            <Clock className="w-12 h-12 mb-3 text-slate-300" />
            <h3 className="text-base font-black text-slate-500 mb-1">No Reviews Submitted</h3>
            <p className="text-xs font-medium text-slate-400 text-center max-w-xs">
              When you submit a review log, it will appear here for your mentor to evaluate and approve.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#EADBD0] rounded-2xl">
            <table className="w-full text-left text-sm border-collapse bg-white">
              <thead>
                <tr className="bg-[#FAF2EC] border-b border-[#EADBD0] text-[11px] font-black text-[#111827] uppercase tracking-wider">
                  <th className="py-3.5 px-4">Review #</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Stage</th>
                  <th className="py-3.5 px-4">Work Completed & Demo</th>
                  <th className="py-3.5 px-4">Attendance</th>
                  <th className="py-3.5 px-4">Mentor Feedback</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBD0]">
                {studentTeamDiary.map((entry, idx) => (
                  <tr key={entry.id} className="hover:bg-[#FAF2EC]/30 transition-colors">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="bg-[#111827] text-white text-xs font-bold px-3 py-1 rounded-full font-serif">
                        {entry.reviewNumber || `Review ${String(idx + 1).padStart(2, '0')}`}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-xs font-bold text-slate-600 font-serif">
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
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-xs">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {(userTeam.members || []).map(m => {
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
                      {entry.mentorFeedback ? (
                        <div className="bg-emerald-50/70 border border-emerald-200/60 p-2.5 rounded-xl text-slate-700 leading-snug">
                          <span className="font-bold text-[#0B2E26] text-[10px] block mb-0.5">Mentor Feedback:</span>
                          <span className="line-clamp-2 font-medium">{entry.mentorFeedback}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Awaiting mentor review</span>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-center">
                      {entry.status === 'Pending' ? (
                        <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-800 px-3 py-1 rounded-full font-bold">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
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
    </div>
  )
}

{
  showReviewSubmitModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl">
      <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl overflow-hidden border border-[#EADBD0] animate-fade-in flex flex-col max-h-[90vh]">
        <div className="bg-white px-8 py-5 flex items-center justify-between border-b border-[#EADBD0]">
          <div>
            <h2 className="text-xl font-black text-[#111827]">
              New Official Project Review Entry — {userTeam?.name}
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-medium">Record review date, attendance, work completed & demonstrated progress for mentor approval</p>
          </div>
          <button onClick={() => setShowReviewSubmitModal(false)} className="bg-slate-100 hover:bg-slate-200 p-2 rounded-full text-slate-500 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleReviewSubmit} className="p-8 overflow-y-auto space-y-6 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Review Number</label>
              <input
                type="text"
                placeholder="e.g. Review 01"
                value={reviewFormData.reviewNumber}
                onChange={e => setReviewFormData({ ...reviewFormData, reviewNumber: e.target.value })}
                className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-serif font-bold focus:outline-none focus:ring-2 focus:ring-[#FF5F38]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Review Date</label>
              <input type="date" required value={reviewFormData.date} onChange={e => setReviewFormData({ ...reviewFormData, date: e.target.value })} className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-serif font-bold" />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Next Review Date</label>
              <input type="date" value={reviewFormData.nextReviewDate} onChange={e => setReviewFormData({ ...reviewFormData, nextReviewDate: e.target.value })} className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-serif font-bold" />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-2">Record Student Attendance</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(userTeam?.members || []).map(m => {
                const status = reviewFormData.attendanceMap[m.name] || 'Absent';
                return (
                  <div key={m.regNo} className="bg-[#FAF2EC] p-3 rounded-2xl border border-[#EADBD0] flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm text-[#111827]">{m.name}</div>
                      <div className="text-[10px] text-slate-500 font-serif">USN: {m.regNo}</div>
                    </div>
                    <div className="flex bg-white rounded-xl overflow-hidden border border-[#EADBD0] shadow-sm">
                      <button type="button" onClick={() => setReviewFormData(prev => ({ ...prev, attendanceMap: { ...prev.attendanceMap, [m.name]: 'Present' } }))} className={`px-3 py-1 text-xs font-bold transition ${status === 'Present' ? 'bg-[#0B2E26] text-white' : 'text-slate-500 hover:bg-slate-50'}`}>Present</button>
                      <button type="button" onClick={() => setReviewFormData(prev => ({ ...prev, attendanceMap: { ...prev.attendanceMap, [m.name]: 'Absent' } }))} className={`px-3 py-1 text-xs font-bold transition ${status === 'Absent' ? 'bg-red-50 text-red-600' : 'text-slate-500 hover:bg-slate-50'}`}>Absent</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Work Completed Since Last Review</label>
              <textarea rows={3} required placeholder="Students completed database setup..." value={reviewFormData.workCompleted} onChange={e => setReviewFormData({ ...reviewFormData, workCompleted: e.target.value })} className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"></textarea>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Work Demonstrated by Students</label>
              <textarea rows={3} placeholder="Demonstrated user login..." value={reviewFormData.workDemonstrated} onChange={e => setReviewFormData({ ...reviewFormData, workDemonstrated: e.target.value })} className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium"></textarea>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Current Project Stage</label>
            <select value={reviewFormData.stage} onChange={e => setReviewFormData({ ...reviewFormData, stage: e.target.value })} className="w-full px-3 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-bold">
              <option>Project Selection</option>
              <option>Problem Identification</option>
              <option>Research & SRS</option>
              <option>Planning & Architecture</option>
              <option>Design & Prototype</option>
              <option>Development</option>
              <option>Testing & QA</option>
              <option>Documentation</option>
              <option>Final Presentation</option>
              <option>Final Submission</option>
            </select>
          </div>

          <div className="pt-4 border-t border-[#EADBD0] flex justify-end gap-3">
            <button type="button" onClick={() => setShowReviewSubmitModal(false)} className="px-6 py-2.5 rounded-xl border border-[#EADBD0] text-slate-600 font-bold hover:bg-slate-100 cursor-pointer text-sm">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white text-sm font-extrabold shadow-md cursor-pointer rounded-xl">Submit Review Entry</button>
          </div>
        </form>
      </div>
    </div>
  )
}

{/* MODAL: UPDATE STAGE & PROGRESS */ }
{
  showProgressUpdateModal && userTeam && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm shadow-2xl">
      <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-lg overflow-hidden border border-[#EADBD0] animate-fade-in flex flex-col">
        <div className="bg-[#FAF2EC] px-6 py-5 flex items-center justify-between border-b border-[#EADBD0]">
          <div>
            <h3 className="text-base font-black text-[#111827]">
              Submit Stage & Progress Update
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Request stage transition & milestone completion for mentor approval
            </p>
          </div>
          <button
            onClick={() => setShowProgressUpdateModal(false)}
            className="bg-white hover:bg-slate-100 p-2 rounded-2xl border border-[#EADBD0] text-slate-500 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleProgressUpdateSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Project Lifecycle Stage</label>
            <select
              value={progressUpdateForm.stage}
              onChange={e => setProgressUpdateForm({ ...progressUpdateForm, stage: e.target.value })}
              className="w-full px-3 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-bold text-[#111827]"
            >
              {[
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
              ].map(stg => (
                <option key={stg} value={stg}>{stg}</option>
              ))}
            </select>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Current Approved: <strong>{userTeam.currentStage || 'Development'}</strong>
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">Completion Percentage</label>
              <span className="font-serif font-black text-sm text-[#FF5F38]">{progressUpdateForm.progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progressUpdateForm.progress}
              onChange={e => setProgressUpdateForm({ ...progressUpdateForm, progress: e.target.value })}
              className="w-full accent-[#FF5F38] cursor-pointer"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Work Done & Deliverable Justification</label>
            <textarea
              rows={3}
              required
              placeholder="Describe the modules completed, code commits, tests passed, or reports prepared for this milestone..."
              value={progressUpdateForm.notes}
              onChange={e => setProgressUpdateForm({ ...progressUpdateForm, notes: e.target.value })}
              className="w-full p-3 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl font-medium focus:outline-none focus:border-[#FF5F38]"
            />
          </div>

          <div className="pt-3 border-t border-[#EADBD0] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProgressUpdateModal(false)}
              className="px-5 py-2.5 rounded-xl border border-[#EADBD0] text-slate-600 font-bold hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-extrabold shadow-md cursor-pointer rounded-xl"
            >
              Submit for Approval
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

{
  showEReportModal && (
    <EReportView team={userTeam} onClose={() => setShowEReportModal(false)} />
  )
}
    </div >
  );
}
