"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  MAX_MENTOR_TEAMS,
  generateTeamJoinCode,
  getNextTeamSequenceInfo,
  normalizeTeamJoinCode,
} from '@/lib/teamCode';

function ensureTeamsHaveJoinCodes(teams = []) {
  const taken = new Set(
    teams.map((t) => normalizeTeamJoinCode(t?.joinCode)).filter(Boolean)
  );
  return teams.map((t) => {
    const existing = normalizeTeamJoinCode(t?.joinCode);
    if (existing) {
      return t.joinCode === existing ? t : { ...t, joinCode: existing };
    }
    const code = generateTeamJoinCode(taken);
    taken.add(code);
    return { ...t, joinCode: code };
  });
}

function mapServerTeamToAppTeam(serverTeam, existingTeam = null) {
  const mappedMembers = (serverTeam.members || []).map((m) => ({
    name: m.name || 'Student',
    email: m.email || '',
    phone: m.phone || m.phoneNumber || null,
    phoneNumber: m.phoneNumber || m.phone || null,
    regNo: m.regNo || m.rollNumber || '—',
    rollNumber: m.rollNumber || m.regNo || '—',
    role: m.role === 'Team Creator' ? 'Team Leader' : (m.role || 'Team Member'),
    status: m.status === 'ACCEPTED' || m.status === 'Accepted' ? 'Accepted' : (m.status || 'Accepted'),
  }));
  const mappedInvites = (serverTeam.pendingInvitations || []).map((inv) => ({
    id: inv.id,
    email: inv.receiverEmail || inv.email || '',
    receiverName: inv.receiverName || 'Invited Student',
    receiverRoll: inv.receiverRoll || 'N/A',
    status: inv.status === 'PENDING' || inv.status === 'Pending' ? 'Pending' : (inv.status || 'Pending'),
  }));

  const latestServerProject = Array.isArray(serverTeam.projects) ? serverTeam.projects[0] : null;
  const serverDomain =
    serverTeam.domain && serverTeam.domain !== 'Pending Selection'
      ? serverTeam.domain
      : latestServerProject?.domain && latestServerProject.domain !== 'Pending Selection'
      ? latestServerProject.domain
      : '';
  const rawServerTitle = serverTeam.projectTitle || latestServerProject?.projectTitle || latestServerProject?.title || '';
  const serverTitle =
    rawServerTitle === `${serverTeam.teamName} Project` && !serverDomain
      ? ''
      : rawServerTitle;
  const serverProblem =
    serverTeam.problemStatement ||
    (latestServerProject?.problemStatement &&
    latestServerProject.problemStatement !== 'Mentor supervision requested prior to topic lock.'
      ? latestServerProject.problemStatement
      : '') ||
    '';
  const serverShortDesc =
    serverTeam.shortDescription ||
    (latestServerProject?.description &&
    latestServerProject.description !== 'Project created upon faculty mentor request'
      ? latestServerProject.description
      : '') ||
    latestServerProject?.abstract ||
    '';
  const resolvedDomain = serverDomain || existingTeam?.domain || '';
  const resolvedProjectTitle = serverTitle || existingTeam?.projectTitle || '';
  const resolvedPapers =
    Array.isArray(serverTeam.researchPapers) && serverTeam.researchPapers.length > 0
      ? serverTeam.researchPapers
      : serverTeam.hasLiteratureMeta
      ? serverTeam.researchPapers || []
      : existingTeam?.researchPapers || [];
  const resolvedBasePaper =
    serverTeam.hasLiteratureMeta
      ? serverTeam.basePaper || null
      : serverTeam.basePaper || existingTeam?.basePaper || null;
  const resolvedDocuments =
    Array.isArray(serverTeam.documents) && serverTeam.documents.length > 0
      ? serverTeam.documents
      : serverTeam.hasLiteratureMeta
      ? serverTeam.documents || []
      : existingTeam?.documents || [];
  const resolvedDiary =
    Array.isArray(serverTeam.projectDiary) && serverTeam.projectDiary.length > 0
      ? serverTeam.projectDiary
      : serverTeam.hasLiteratureMeta
      ? serverTeam.projectDiary || []
      : existingTeam?.projectDiary || [];
  const existingCia = existingTeam?.marks?.cia || {};
  const ciaResearch =
    resolvedPapers.length >= 5
      ? 5
      : resolvedPapers.length > 0
      ? Math.floor((resolvedPapers.length / 5) * 5)
      : existingCia.researchReview || 0;

  return {
    ...(existingTeam || {}),
    id: existingTeam?.id || serverTeam.id,
    dbId: serverTeam.id,
    sequenceNumber: serverTeam.sequenceNumber ?? existingTeam?.sequenceNumber,
    name: serverTeam.teamName || existingTeam?.name || serverTeam.id,
    teamName: serverTeam.teamName || existingTeam?.teamName || existingTeam?.name,
    joinCode: serverTeam.joinCode || existingTeam?.joinCode || generateTeamJoinCode(),
    leaderName: serverTeam.creatorName || existingTeam?.leaderName || mappedMembers.find(m => m.role === 'Team Leader')?.name || mappedMembers[0]?.name || '',
    leaderEmail: serverTeam.leaderEmail || serverTeam.creatorEmail || existingTeam?.leaderEmail || mappedMembers[0]?.email || '',
    creatorId: serverTeam.creatorId || existingTeam?.creatorId,
    status: existingTeam?.status || 'Pending Approval',
    mentorId: serverTeam.mentorId ?? existingTeam?.mentorId ?? null,
    mentorName: serverTeam.mentorName ?? existingTeam?.mentorName ?? null,
    mentorEmail: serverTeam.mentorEmail ?? existingTeam?.mentorEmail ?? null,
    mentorStatus: serverTeam.mentorStatus || existingTeam?.mentorStatus || 'Pending',
    reviewerName: serverTeam.reviewerName ?? existingTeam?.reviewerName ?? null,
    hasLiteratureMeta: Boolean(serverTeam.hasLiteratureMeta),
    domain: resolvedDomain,
    domainReason: serverTeam.domainReason || existingTeam?.domainReason || '',
    projectTitle: resolvedProjectTitle,
    problemStatement: serverProblem || existingTeam?.problemStatement || '',
    shortDescription: serverShortDesc || existingTeam?.shortDescription || '',
    currentSemester: serverTeam.semester ? `${serverTeam.semester}th Semester` : (existingTeam?.currentSemester || '6th Semester'),
    members: mappedMembers.length > 0 ? mappedMembers : (existingTeam?.members || []),
    invitations: mappedInvites,
    researchPapers: resolvedPapers,
    basePaper: resolvedBasePaper,
    documents: resolvedDocuments,
    projectDiary: resolvedDiary,
    marks: {
      cia: {
        teamFormation: existingCia.teamFormation ?? 5,
        mentorSelection: (serverTeam.mentorId ?? existingTeam?.mentorId) ? 5 : (existingCia.mentorSelection ?? 0),
        domainSelection: resolvedDomain ? 5 : (existingCia.domainSelection ?? 0),
        problemIdentification: resolvedProjectTitle ? 5 : (existingCia.problemIdentification ?? 0),
        researchReview: ciaResearch,
        total: existingCia.total ?? 5,
      },
      endSem: existingTeam?.marks?.endSem || { presentation: 0, finalReport: 0, total: 0 },
      totalMarks: existingTeam?.marks?.totalMarks ?? 5,
      status: existingTeam?.marks?.status || 'Draft',
    },
  };
}

const AppContext = createContext();

export const initialData = {
  // Authentication state
  currentUser: null, // null when logged out, or user object when logged in
  activeRole: 'student', // 'student' | 'mentor' | 'reviewer' | 'coordinator'
  
  // User profiles per role (populated dynamically from authenticated session)
  studentProfile: {
    photo: '',
    fullName: 'Student',
    registerNo: '',
    registerNoLocked: false,
    email: '',
    phone: '',
    department: 'Department of Computer Science & Engineering',
    programme: 'B.Tech',
    course: 'Project Work & Viva-Voce',
    semester: '6th Semester',
    academicYear: '2025 - 2026',
    teamId: null
  },

  mentorProfile: {
    fullName: 'Faculty Mentor',
    employeeId: 'EMP-FACULTY',
    email: '',
    phone: '',
    department: 'Department of Computer Science & Engineering',
    designation: 'Assistant Professor',
    areaOfExpertise: ''
  },

  reviewerProfile: {
    fullName: 'External Reviewer',
    employeeId: 'EMP-REVIEWER',
    department: 'Computer Science & Engineering',
    designation: 'External Reviewer',
    email: ''
  },

  coordinatorProfile: {
    fullName: 'Dr. Marcus Sterling',
    employeeId: 'EMP-1001',
    email: 'coordinator@college.edu',
    department: 'Department of Computer Science & Engineering',
    designation: 'Head of Department & Project Coordinator'
  },

  // Teams list (starts empty; synced from live PostgreSQL API & user actions)
  teams: [],

  // Mentors list (synced from live PostgreSQL)
  mentors: [],

  // Reviewers list (synced from live PostgreSQL)
  reviewers: [],

  // Private Project Diary entries
  projectDiary: [],

  // Review Evaluation Rubric Parameters
  rubricParameters: [
    { key: 'problemUnderstanding', label: 'Problem Understanding & Scope', maxMarks: 10 },
    { key: 'literatureReview', label: 'Literature Review & Paper Survey', maxMarks: 10 },
    { key: 'technicalKnowledge', label: 'Technical Knowledge & Design', maxMarks: 10 },
    { key: 'progress', label: 'Progress & Execution Consistency', maxMarks: 10 },
    { key: 'presentation', label: 'Presentation & Q/A Performance', maxMarks: 10 }
  ],

  // Evaluation Marks recorded by Reviewers
  evaluations: [],

  // Scheduled Reviews
  reviews: [],

  // Coordinator Notice Board
  notices: [],

  // System Notifications
  notifications: [],

  // Official Templates
  templates: [
    { id: 'T-01', name: 'Official 6th Sem Structured E-Report Format', type: 'PDF / Document Guide', size: '1.2 MB', updated: 'Sep 01, 2025', url: '#' },
    { id: 'T-02', name: 'Official Mid-Semester Presentation Deck (.pptx)', type: 'PowerPoint Template', size: '3.4 MB', updated: 'Sep 01, 2025', url: '#' }
  ],

  // Student Doubts & Queries
  studentQueries: []
};

export const AppProvider = ({ children }) => {
  const [data, setData] = useState(initialData);
  const [isLoaded, setIsLoaded] = useState(false);
  const skipNextStorageWriteRef = React.useRef(false);
  const serverSyncEpochRef = React.useRef(0);

  useEffect(() => {
    // Clear old legacy cache keys that caused persistent stale display
    localStorage.removeItem('nexus_academic_data_save');
    localStorage.removeItem('nexus_academic_data_v3');
    localStorage.removeItem('nexus_academic_data_v4');
    localStorage.removeItem('nexus_academic_data_v6');
    localStorage.removeItem('nexus_academic_data_v7');
    localStorage.removeItem('nexus_academic_data_v8');
    const saved = localStorage.getItem('nexus_academic_data_v9');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        parsed.teams = ensureTeamsHaveJoinCodes(parsed.teams || []);
        setData(parsed);
      } catch (e) {
        setData(initialData);
      }
    } else {
      setData(initialData);
    }
    setIsLoaded(true);
  }, []);

  // Multi-tab real-time sync
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'nexus_academic_data_v9' && e.newValue) {
        try {
          const updated = JSON.parse(e.newValue);
          skipNextStorageWriteRef.current = true;
          setData(updated);
        } catch (err) {
          console.error("Storage parse error:", err);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (skipNextStorageWriteRef.current) {
      skipNextStorageWriteRef.current = false;
      return;
    }
    try {
      const compact = {
        ...data,
        teams: (data.teams || []).map((t) => ({
          ...t,
          documents: Array.isArray(t.documents)
            ? t.documents.map((d) =>
                d && typeof d === 'object' && d.dataUrl
                  ? { ...d, hasDataUrl: true, dataUrl: undefined }
                  : d
              )
            : t.documents,
        })),
      };
      localStorage.setItem('nexus_academic_data_v9', JSON.stringify(compact));
    } catch {
      // Ignore storage quota issues so React state stays intact
    }
  }, [data, isLoaded]);

  // Authentication Actions
  const login = (role, email, password) => {
    let profile = null;
    if (role === 'student') profile = { ...data.studentProfile, email: email || data.studentProfile.email };
    else if (role === 'mentor') profile = { ...data.mentorProfile, email: email || data.mentorProfile.email };
    else if (role === 'reviewer') profile = { ...data.reviewerProfile, email: email || data.reviewerProfile.email };
    else if (role === 'coordinator') profile = { ...data.coordinatorProfile, email: email || data.coordinatorProfile.email };

    setData(prev => ({
      ...prev,
      currentUser: { ...profile, role },
      activeRole: role,
      notifications: [
        { id: `N-${Date.now()}`, text: `🔒 Logged in successfully as ${profile?.fullName || role}`, time: 'Just now', read: false, role },
        ...prev.notifications
      ]
    }));
  };

  const demoLogin = (role) => {
    login(role, null, null);
  };

  const logout = () => {
    setData(prev => ({
      ...prev,
      currentUser: null
    }));
  };

  const setRole = (role) => {
    setData(prev => ({
      ...prev,
      activeRole: role,
      currentUser: prev.currentUser ? { ...prev.currentUser, role } : null
    }));
  };

  // Student Actions
  const updateStudentProfile = (updatedFields) => {
    setData(prev => ({
      ...prev,
      studentProfile: { ...prev.studentProfile, ...updatedFields }
    }));
  };

  const upsertTeamFromServer = (serverTeam) => {
    if (!serverTeam) return null;
    serverSyncEpochRef.current += 1;
    let mergedTeam = null;
    setData(prev => {
      const existing = (prev.teams || []).find(
        t =>
          t.id === serverTeam.id ||
          t.dbId === serverTeam.id ||
          (t.name && serverTeam.teamName && t.name.toLowerCase() === serverTeam.teamName.toLowerCase() &&
            (!t.leaderEmail || !serverTeam.leaderEmail || t.leaderEmail.toLowerCase() === serverTeam.leaderEmail.toLowerCase()))
      );
      mergedTeam = mapServerTeamToAppTeam(serverTeam, existing);
      const updatedTeams = existing
        ? prev.teams.map(t => (t === existing ? mergedTeam : t))
        : [...prev.teams, mergedTeam];
      return {
        ...prev,
        teams: ensureTeamsHaveJoinCodes(updatedTeams),
      };
    });
    return mergedTeam;
  };

  const syncServerTeams = (serverTeams = [], activeUserEmail = '', expectedEpoch) => {
    if (!Array.isArray(serverTeams)) return;
    if (expectedEpoch !== undefined && expectedEpoch !== serverSyncEpochRef.current) return;
    const cleanEmail = String(activeUserEmail || '').trim().toLowerCase();
    setData(prev => {
      const serverIds = new Set(serverTeams.map(st => st.id));
      let nextTeams = (prev.teams || []).filter(t => {
        if (t.dbId && serverIds.has(t.dbId)) return true;
        if (!cleanEmail) return !t.dbId;
        const involvesActiveUser =
          (t.leaderEmail && t.leaderEmail.toLowerCase() === cleanEmail) ||
          (t.members || []).some(m => m.email && m.email.toLowerCase() === cleanEmail);
        return !involvesActiveUser;
      });
      for (const st of serverTeams) {
        const idx = nextTeams.findIndex(
          t =>
            t.id === st.id ||
            t.dbId === st.id ||
            (t.name && st.teamName && t.name.toLowerCase() === st.teamName.toLowerCase() &&
              (!t.leaderEmail || !st.leaderEmail || t.leaderEmail.toLowerCase() === st.leaderEmail.toLowerCase()))
        );
        if (idx !== -1) {
          nextTeams[idx] = mapServerTeamToAppTeam(st, nextTeams[idx]);
        } else {
          nextTeams.push(mapServerTeamToAppTeam(st, null));
        }
      }
      return {
        ...prev,
        teams: ensureTeamsHaveJoinCodes(nextTeams),
      };
    });
  };

  const createTeam = (submittedTeamName = '', overrideUser = null, serverTeam = null) => {
    const autoSeqInfo = getNextTeamSequenceInfo(data.teams || []);
    const sequenceNumber = serverTeam?.sequenceNumber ?? autoSeqInfo.sequenceNumber;
    const autoFormattedId = autoSeqInfo.formattedId;
    const teamName = (serverTeam?.teamName || submittedTeamName || autoFormattedId).trim();
    const newTeamId = serverTeam?.id || teamName;
    const activeUser = overrideUser || data.currentUser || data.studentProfile;
    const existingCodes = (data.teams || []).map(t => t.joinCode);
    const joinCode = normalizeTeamJoinCode(serverTeam?.joinCode) || generateTeamJoinCode(existingCodes);
    const newTeam = serverTeam
      ? mapServerTeamToAppTeam({ ...serverTeam, sequenceNumber, joinCode }, null)
      : {
          id: newTeamId,
          dbId: null,
          sequenceNumber,
          name: teamName,
          teamName,
          joinCode,
          leaderName: activeUser.fullName || activeUser.name || (activeUser.email ? activeUser.email.split('@')[0] : 'Team Leader'),
          leaderEmail: activeUser.email,
          status: 'Pending Approval',
          mentorId: null,
          mentorName: null,
          mentorStatus: 'Pending',
          domain: '',
          domainReason: '',
          projectTitle: '',
          problemStatement: '',
          shortDescription: '',
          currentSemester: '6th Semester',
          members: [
            {
              name: activeUser.fullName || activeUser.name || (activeUser.email ? activeUser.email.split('@')[0] : 'Team Leader'),
              email: activeUser.email,
              phone: activeUser.phone || activeUser.phoneNumber || activeUser.studentProfile?.phoneNumber || null,
              phoneNumber: activeUser.phoneNumber || activeUser.phone || activeUser.studentProfile?.phoneNumber || null,
              regNo: activeUser.registerNo || activeUser.rollNumber || activeUser.studentProfile?.rollNumber || 'NEW-REG',
              role: 'Team Leader',
              status: 'Accepted'
            }
          ],
          invitations: [],
          researchPapers: [],
          marks: {
            cia: { teamFormation: 5, mentorSelection: 0, domainSelection: 0, problemIdentification: 0, researchReview: 0, total: 5 },
            endSem: { presentation: 0, finalReport: 0, total: 0 },
            totalMarks: 5,
            status: 'Draft'
          }
        };

    setData(prev => {
      const withoutDup = (prev.teams || []).filter(t => t.id !== newTeamId);
      return {
        ...prev,
        teams: [...withoutDup, newTeam],
        studentProfile: { ...prev.studentProfile, teamId: newTeamId },
        notifications: [
          { id: `N-${Date.now()}`, text: `🎉 Team "${teamName}" created! Join Code: ${joinCode}`, time: 'Just now', read: false, role: 'student' },
          ...prev.notifications
        ]
      };
    });
    return newTeam;
  };

  const deleteTeam = (teamId) => {
    const target = (data.teams || []).find(t => t.id === teamId || t.dbId === teamId);
    const label = target?.name || target?.teamName || teamId;
    setData(prev => ({
      ...prev,
      teams: (prev.teams || []).filter(t => t.id !== teamId && t.dbId !== teamId),
      studentProfile:
        prev.studentProfile?.teamId === teamId || prev.studentProfile?.teamId === target?.id
          ? { ...prev.studentProfile, teamId: null }
          : prev.studentProfile,
      notifications: [
        { id: `N-${Date.now()}`, text: `🗑️ Team "${label}" has been deleted.`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
  };

  const regenerateTeamJoinCode = (teamId, explicitCode = null) => {
    const existingCodes = (data.teams || []).map(t => t.joinCode);
    const nextCode = normalizeTeamJoinCode(explicitCode) || generateTeamJoinCode(existingCodes);
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t =>
        (t.id === teamId || t.dbId === teamId) ? { ...t, joinCode: nextCode } : t
      ),
      notifications: [
        { id: `N-${Date.now()}`, text: `🔑 Team join code updated to ${nextCode}.`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
    return nextCode;
  };

  const joinTeamByCode = (rawCode, overrideUser = null, serverTeam = null) => {
    const cleanCode = normalizeTeamJoinCode(rawCode);
    if (!cleanCode && !serverTeam) {
      return { success: false, error: 'Please enter a valid team join code.' };
    }

    const activeUser = overrideUser || data.currentUser || data.studentProfile;
    const activeEmail = (activeUser?.email || '').trim().toLowerCase();

    if (serverTeam) {
      const merged = upsertTeamFromServer(serverTeam);
      setData(prev => ({
        ...prev,
        studentProfile: { ...prev.studentProfile, teamId: merged?.id || serverTeam.id },
        notifications: [
          { id: `N-${Date.now()}`, text: `🤝 Joined team "${serverTeam.teamName}" using code ${cleanCode || serverTeam.joinCode}!`, time: 'Just now', read: false, role: 'student' },
          ...prev.notifications
        ]
      }));
      return { success: true, team: merged || serverTeam };
    }

    const targetTeam = (data.teams || []).find(
      t => normalizeTeamJoinCode(t.joinCode) === cleanCode
    );

    if (!targetTeam) {
      return { success: false, error: 'Invalid team join code. Please verify the code shared by your team leader.' };
    }

    const alreadyMember =
      (targetTeam.leaderEmail && activeEmail && targetTeam.leaderEmail.toLowerCase() === activeEmail) ||
      (targetTeam.members || []).some(m => m.email && activeEmail && m.email.toLowerCase() === activeEmail);

    if (alreadyMember) {
      return { success: false, error: `You are already a member of ${targetTeam.name || targetTeam.id}.` };
    }

    const newMember = {
      name: activeUser?.fullName || activeUser?.name || (activeEmail ? activeEmail.split('@')[0] : 'Team Member'),
      email: activeUser?.email || '',
      phone: activeUser?.phone || activeUser?.phoneNumber || activeUser?.studentProfile?.phoneNumber || null,
      phoneNumber: activeUser?.phoneNumber || activeUser?.phone || activeUser?.studentProfile?.phoneNumber || null,
      regNo: activeUser?.registerNo || activeUser?.rollNumber || activeUser?.studentProfile?.rollNumber || `24BTCE${Math.floor(100 + Math.random() * 800)}`,
      role: 'Team Member',
      status: 'Accepted'
    };

    const updatedTeam = {
      ...targetTeam,
      invitations: (targetTeam.invitations || []).filter(inv => inv.email?.toLowerCase() !== activeEmail),
      members: [...(targetTeam.members || []), newMember]
    };

    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => (t.id === targetTeam.id ? updatedTeam : t)),
      studentProfile: { ...prev.studentProfile, teamId: targetTeam.id },
      notifications: [
        { id: `N-${Date.now()}`, text: `🤝 Joined team "${targetTeam.name || targetTeam.id}" with code ${cleanCode}!`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));

    return { success: true, team: updatedTeam };
  };

  const sendInvitation = (teamId, email) => {
    const cleanEmail = email?.trim().toLowerCase();
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          const existingInvites = t.invitations || [];
          if (existingInvites.some(inv => inv.email?.toLowerCase() === cleanEmail)) return t;
          return { ...t, invitations: [...existingInvites, { email: email.trim(), status: 'Pending' }] };
        }
        return t;
      }),
      notifications: [
        { id: `N-${Date.now()}`, text: `📩 Invitation sent to ${email}.`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
  };

  const respondToInvitation = (teamId, email, response) => {
    const cleanEmail = email?.trim().toLowerCase();
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          const updatedInvites = (t.invitations || []).filter(i => i.email?.toLowerCase() !== cleanEmail);
          let updatedMembers = [...t.members];
          if (response === 'Accepted') {
            const memberName = email.split('@')[0].replace('.', ' ').toUpperCase();
            updatedMembers.push({
              name: memberName,
              email: email.trim(),
              regNo: `24BTCE${Math.floor(100 + Math.random() * 800)}`,
              role: 'Team Member',
              status: 'Accepted'
            });
          }
          return { ...t, invitations: updatedInvites, members: updatedMembers };
        }
        return t;
      }),
      notifications: [
        { id: `N-${Date.now()}`, text: `🤝 ${email} has ${response.toLowerCase()} team invitation.`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
  };

  const selectMentor = (teamId, mentorInput) => {
    if (!mentorInput || !mentorInput.trim()) return { success: false, error: 'Mentor is required.' };
    const cleanInput = mentorInput.trim();

    const foundById = data.mentors.find(m => m.id === cleanInput);
    const foundByEmail = data.mentors.find(m => m.email?.toLowerCase() === cleanInput.toLowerCase());
    const foundByName = data.mentors.find(m => m.name?.toLowerCase() === cleanInput.toLowerCase());
    const foundObj = foundById || foundByEmail || foundByName;

    const mentorId = foundObj ? foundObj.id : `MENTOR-${Date.now()}`;
    const mentorName = foundObj ? foundObj.name : cleanInput;
    const mentorEmail = foundObj ? foundObj.email : (cleanInput.includes('@') ? cleanInput : '');

    const currentMentorTeamCount = (data.teams || []).filter(
      t =>
        t.id !== teamId &&
        (t.mentorId === mentorId ||
          (t.mentorName && t.mentorName.trim().toLowerCase() === mentorName.trim().toLowerCase()))
    ).length;

    if (currentMentorTeamCount >= MAX_MENTOR_TEAMS) {
      return {
        success: false,
        error: `${mentorName} already has ${currentMentorTeamCount}/${MAX_MENTOR_TEAMS} teams assigned. No more than ${MAX_MENTOR_TEAMS} teams can be assigned to a mentor.`,
      };
    }

    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? {
        ...t,
        mentorId,
        mentorName,
        mentorEmail: mentorEmail || mentorName,
        mentorStatus: 'Pending',
        marks: {
          ...t.marks,
          cia: {
            ...t.marks?.cia,
            mentorSelection: 5
          }
        }
      } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `📤 Mentor supervision request sent to ${mentorName || mentorEmail}.`, time: 'Just now', read: false, role: 'student' },
        { id: `N-${Date.now()}-m`, text: `📬 New mentor supervision request from ${prev.teams.find(t => t.id === teamId)?.name || 'Team'} for ${mentorName}!`, time: 'Just now', read: false, role: 'mentor' },
        ...prev.notifications
      ]
    }));
    return { success: true };
  };

  const setDomainAndTopic = (teamId, domain, domainReason, projectTitle, problemStatement, shortDescription) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? {
        ...t, domain, domainReason, projectTitle, problemStatement, shortDescription,
        marks: { ...t.marks, cia: { ...t.marks.cia, domainSelection: 5, problemIdentification: 5 } }
      } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `💾 Domain & Topic configuration securely saved!`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
  };

  const addResearchPaper = (teamId, paper) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          const newPapers = [...t.researchPapers, { id: t.researchPapers.length + 1, ...paper }];
          const ciaReviewScore = newPapers.length >= 5 ? 5 : Math.floor((newPapers.length / 5) * 5);
          return {
            ...t,
            researchPapers: newPapers,
            marks: { ...t.marks, cia: { ...t.marks.cia, researchReview: ciaReviewScore } }
          };
        }
        return t;
      })
    }));
  };

  const clearResearchPapers = (teamId) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          return {
            ...t,
            researchPapers: [],
            basePaper: null,
            marks: { ...t.marks, cia: { ...t.marks.cia, researchReview: 0 } }
          };
        }
        return t;
      })
    }));
  };

  const setBasePaper = (teamId, paperId) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          const selected = t.researchPapers.find(p => p.id === paperId);
          return {
            ...t,
            basePaper: selected
          };
        }
        return t;
      }),
      notifications: [
        ...prev.notifications,
        { id: `N-${Date.now()}`, text: `📄 Base paper successfully set!`, time: 'Just now', read: false, role: 'student' }
      ]
    }));
  };

  // Mentor Actions
  const respondToMentorRequest = (teamId, accept) => {
    if (accept) {
      const target = (data.teams || []).find(t => t.id === teamId);
      if (target) {
        const count = (data.teams || []).filter(
          t =>
            t.id !== teamId &&
            t.mentorStatus === 'Accepted' &&
            ((target.mentorId && t.mentorId === target.mentorId) ||
              (target.mentorName && t.mentorName?.trim().toLowerCase() === target.mentorName.trim().toLowerCase()))
        ).length;
        if (count >= MAX_MENTOR_TEAMS) {
          return {
            success: false,
            error: `Capacity Limit Reached: A mentor cannot guide more than ${MAX_MENTOR_TEAMS} teams.`,
          };
        }
      }
    }
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? {
        ...t,
        mentorStatus: accept ? 'Accepted' : 'Rejected',
        status: accept ? 'Approved' : t.status,
        marks: { ...t.marks, cia: { ...t.marks.cia, mentorSelection: accept ? 5 : 0 } }
      } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `🔔 Mentor request ${accept ? 'ACCEPTED' : 'REJECTED'}.`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
    return { success: true };
  };

  const addProjectDiaryEntry = (entry) => {
    const newEntry = {
      id: `DIARY-${Date.now()}`,
      mentorName: data.mentorProfile.fullName,
      ...entry
    };
    setData(prev => ({
      ...prev,
      projectDiary: [newEntry, ...prev.projectDiary],
      notifications: [
        { id: `N-${Date.now()}`, text: `📖 Guidance entry added for ${entry.teamName}.`, time: 'Just now', read: false, role: 'mentor' },
        ...prev.notifications
      ]
    }));
  };

  const updateProjectProgress = (teamId, currentStage, progress) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? { ...t, currentStage, progress: Number(progress) } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `📈 Progress updated for Team ${teamId}: ${currentStage} (${progress}%)`, time: 'Just now', read: false, role: 'mentor' },
        ...prev.notifications
      ]
    }));
  };

  const submitProjectProgressUpdate = (teamId, updateData) => {
    setData(prev => {
      const targetTeam = prev.teams.find(t => t.id === teamId);
      const teamName = targetTeam ? targetTeam.name : `Team ${teamId}`;
      const newPending = {
        stage: updateData.stage || 'Development',
        progress: Number(updateData.progress || 50),
        notes: updateData.notes || '',
        submittedBy: updateData.submittedBy || 'Student Team Leader',
        submittedAt: new Date().toISOString().split('T')[0],
        status: 'Pending'
      };

      return {
        ...prev,
        teams: prev.teams.map(t => t.id === teamId ? { ...t, pendingProgressUpdate: newPending } : t),
        notifications: [
          {
            id: `N-${Date.now()}`,
            text: `📈 ${teamName} submitted a Progress & Stage update: ${newPending.stage} (${newPending.progress}%). Awaiting mentor approval.`,
            time: 'Just now',
            read: false,
            role: 'mentor'
          },
          ...prev.notifications
        ]
      };
    });
  };

  const approveProjectProgressUpdate = (teamId, mentorRemarks = '') => {
    setData(prev => {
      const targetTeam = prev.teams.find(t => t.id === teamId);
      if (!targetTeam || !targetTeam.pendingProgressUpdate) return prev;
      
      const newStage = targetTeam.pendingProgressUpdate.stage;
      const newProgress = targetTeam.pendingProgressUpdate.progress;

      return {
        ...prev,
        teams: prev.teams.map(t => {
          if (t.id === teamId) {
            return {
              ...t,
              currentStage: newStage,
              progress: newProgress,
              pendingProgressUpdate: {
                ...t.pendingProgressUpdate,
                status: 'Approved',
                mentorRemarks
              }
            };
          }
          return t;
        }),
        notifications: [
          {
            id: `N-${Date.now()}`,
            text: `✅ Mentor approved progress update for ${targetTeam.name}: ${newStage} (${newProgress}%).`,
            time: 'Just now',
            read: false,
            role: 'student'
          },
          ...prev.notifications
        ]
      };
    });
  };

  const rejectProjectProgressUpdate = (teamId, reason = '') => {
    setData(prev => {
      const targetTeam = prev.teams.find(t => t.id === teamId);
      if (!targetTeam || !targetTeam.pendingProgressUpdate) return prev;

      return {
        ...prev,
        teams: prev.teams.map(t => {
          if (t.id === teamId) {
            return {
              ...t,
              pendingProgressUpdate: {
                ...t.pendingProgressUpdate,
                status: 'Rejected',
                rejectionReason: reason || 'Mentor requested revisions on the submitted progress.'
              }
            };
          }
          return t;
        }),
        notifications: [
          {
            id: `N-${Date.now()}`,
            text: `⚠️ Progress update for ${targetTeam.name} requires revision: ${reason || 'See mentor comments.'}`,
            time: 'Just now',
            read: false,
            role: 'student'
          },
          ...prev.notifications
        ]
      };
    });
  };

  const addComprehensiveReviewDiaryEntry = (entryData) => {
    const reviewId = `DIARY-${Date.now()}`;
    const newEntry = {
      id: reviewId,
      mentorName: data.mentorProfile.fullName,
      ...entryData
    };

    setData(prev => {
      // Find team
      const targetTeam = prev.teams.find(t => t.id === entryData.teamId);
      if (!targetTeam) return prev;

      // Extract tasks if any
      const newTasks = (entryData.tasksGivenList || []).map((t, idx) => ({
        id: `TASK-${Date.now()}-${idx}`,
        description: t.task,
        assignedStudent: t.student || 'All Members',
        dateAssigned: entryData.date,
        deadline: t.deadline || entryData.nextReviewDate,
        status: 'Pending',
        mentorRemarks: `Assigned during ${entryData.reviewNumber}`
      }));

      const updatedTeams = prev.teams.map(t => {
        if (t.id === entryData.teamId) {
          return {
            ...t,
            progress: Number(entryData.progressPercent) || t.progress,
            currentStage: entryData.stage || t.currentStage,
            lastReviewDate: entryData.date,
            nextReviewDate: entryData.nextReviewDate || t.nextReviewDate,
            tasks: [...(t.tasks || []), ...newTasks]
          };
        }
        return t;
      });

      return {
        ...prev,
        projectDiary: [newEntry, ...prev.projectDiary],
        teams: updatedTeams,
        notifications: [
          { id: `N-${Date.now()}`, text: `📖 ${entryData.reviewNumber} recorded for ${targetTeam.name}!`, time: 'Just now', read: false, role: 'mentor' },
          ...prev.notifications
        ]
      };
    });
  };

  const addMentorTaskToTeam = (teamId, taskObj) => {
    const newTask = {
      id: `TASK-${Date.now()}`,
      status: 'Pending',
      dateAssigned: new Date().toISOString().split('T')[0],
      ...taskObj
    };
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? { ...t, tasks: [...(t.tasks || []), newTask] } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `📌 New task assigned to ${taskObj.assignedStudent}: "${taskObj.description}"`, time: 'Just now', read: false, role: 'mentor' },
        ...prev.notifications
      ]
    }));
  };

  const updateMentorTaskStatus = (teamId, taskId, status, mentorRemarks) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id === teamId) {
          return {
            ...t,
            tasks: (t.tasks || []).map(tk => tk.id === taskId ? { ...tk, status, mentorRemarks: mentorRemarks !== undefined ? mentorRemarks : tk.mentorRemarks } : tk)
          };
        }
        return t;
      })
    }));
  };

  const uploadTeamProjectDocument = (teamId, docObj) => {
    serverSyncEpochRef.current += 1;
    const { dataUrl: _omitDataUrl, ...docMeta } = docObj || {};
    const newDoc = {
      id: docMeta?.id || `DOC-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      url: '#',
      ...docMeta,
      ...(docObj?.dataUrl || docObj?.hasDataUrl ? { hasDataUrl: true } : {}),
    };
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => {
        if (t.id !== teamId && t.dbId !== teamId) return t;
        const filtered = (t.documents || []).filter(d => {
          if (!d) return false;
          if (newDoc.id && d.id === newDoc.id) return false;
          if (
            newDoc.phaseKey &&
            newDoc.reviewKey &&
            newDoc.fieldKey &&
            d.phaseKey === newDoc.phaseKey &&
            d.reviewKey === newDoc.reviewKey &&
            d.fieldKey === newDoc.fieldKey
          ) {
            return false;
          }
          return true;
        });
        return { ...t, documents: [...filtered, newDoc] };
      })
    }));
  };

  const updateMentorProfile = (updatedFields) => {
    setData(prev => ({
      ...prev,
      mentorProfile: { ...prev.mentorProfile, ...updatedFields }
    }));
  };

  const updateReviewerProfile = (updatedFields) => {
    setData(prev => ({
      ...prev,
      reviewerProfile: { ...prev.reviewerProfile, ...updatedFields }
    }));
  };

  const updateCoordinatorProfile = (updatedFields) => {
    setData(prev => ({
      ...prev,
      coordinatorProfile: { ...prev.coordinatorProfile, ...updatedFields }
    }));
  };

  // Reviewer Actions
  const submitReviewerMarks = (teamId, reviewName, scores, comments) => {
    const totalScore = Object.values(scores).reduce((a, b) => Number(a) + Number(b), 0);
    const newEval = {
      id: `EVAL-${Date.now()}`,
      teamId,
      reviewerName: data.reviewerProfile.fullName,
      reviewName,
      reviewDate: new Date().toISOString().split('T')[0],
      scores,
      totalScore,
      comments
    };

    setData(prev => ({
      ...prev,
      evaluations: [newEval, ...prev.evaluations],
      teams: prev.teams.map(t => t.id === teamId ? {
        ...t,
        marks: {
          ...t.marks,
          endSem: {
            presentation: scores.presentation || 9,
            finalReport: Math.min(15, (scores.problemUnderstanding || 8) + (scores.progress || 7)),
            total: Math.min(25, Math.floor(totalScore / 2))
          },
          totalMarks: (t.marks.cia?.total || 25) + Math.min(25, Math.floor(totalScore / 2))
        }
      } : t),
      notifications: [
        { id: `N-${Date.now()}`, text: `📝 Evaluation submitted for Team ${teamId}.`, time: 'Just now', read: false, role: 'reviewer' },
        ...prev.notifications
      ]
    }));
  };  const submitStudentReviewLog = (teamId, entryDetails) => {
    const newEntry = {
      id: `DIARY-${Date.now()}`,
      teamId,
      teamName: data.teams.find(t => t.id === teamId)?.name,
      ...entryDetails,
      status: 'Pending',
    };
    
    setData(prev => ({
      ...prev,
      projectDiary: [newEntry, ...prev.projectDiary],
      notifications: [
        { id: `N-${Date.now()}`, text: `📝 New review submitted by ${newEntry.teamName} pending your approval.`, time: 'Just now', read: false, role: 'mentor' },
        ...prev.notifications
      ]
    }));
  };

  const approveStudentReviewLog = (diaryId, mentorDetails) => {
    setData(prev => {
      const entryIndex = prev.projectDiary.findIndex(d => d.id === diaryId);
      if (entryIndex === -1) return prev;
      
      const updatedDiary = [...prev.projectDiary];
      updatedDiary[entryIndex] = {
        ...updatedDiary[entryIndex],
        ...mentorDetails,
        status: 'Approved'
      };

      return {
        ...prev,
        projectDiary: updatedDiary,
        notifications: [
          { id: `N-${Date.now()}`, text: `✅ Your review (${updatedDiary[entryIndex].reviewNumber}) has been approved by the mentor!`, time: 'Just now', read: false, role: 'student' },
          ...prev.notifications
        ]
      };
    });
  };

  // Coordinator Actions
  const toggleRegisterLock = () => {
    setData(prev => ({
      ...prev,
      studentProfile: { ...prev.studentProfile, registerNoLocked: !prev.studentProfile.registerNoLocked }
    }));
  };

  const approveTeamStatus = (teamId, status) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? { ...t, status } : t)
    }));
  };

  const assignMentorToTeam = (teamId, mentorId) => {
    const mentorObj = data.mentors.find(m => m.id === mentorId);
    if (!mentorObj) return { success: false, error: 'Mentor not found.' };

    const activeCount = (data.teams || []).filter(
      t =>
        t.id !== teamId &&
        t.name !== teamId &&
        (t.mentorId === mentorObj.id ||
          (t.mentorName && t.mentorName.trim().toLowerCase() === mentorObj.name.trim().toLowerCase()))
    ).length;

    if (activeCount >= MAX_MENTOR_TEAMS) {
      return {
        success: false,
        error: `${mentorObj.name} already has ${activeCount}/${MAX_MENTOR_TEAMS} teams assigned. Maximum ${MAX_MENTOR_TEAMS} teams per mentor allowed.`,
      };
    }

    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t =>
        t.id === teamId || t.name === teamId || t.alias === teamId
          ? { ...t, mentorId: mentorObj.id, mentorName: mentorObj.name, mentorEmail: mentorObj.email, mentorStatus: 'Accepted' }
          : t
      )
    }));
    return { success: true };
  };

  const assignReviewerToTeam = (teamId, reviewerId, reviewDeadline = '2026-11-20', reviewerNameOverride = null) => {
    const revObj = (data.reviewers || []).find(r => r.id === reviewerId);
    const revName = reviewerNameOverride || revObj?.name || 'Assigned Reviewer';
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t =>
        t.id === teamId || t.name === teamId || t.alias === teamId
          ? { ...t, reviewerId, reviewerName: revName, reviewDeadline }
          : t
      )
    }));
  };

  const unassignReviewerFromTeam = (teamId) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t =>
        t.id === teamId || t.name === teamId || t.alias === teamId
          ? { ...t, reviewerId: null, reviewerName: null }
          : t
      )
    }));
  };

  const scheduleReview = (reviewData) => {
    const newReview = { id: `REV-EVENT-${Date.now()}`, ...reviewData };
    setData(prev => ({
      ...prev,
      reviews: [newReview, ...prev.reviews],
      notifications: [
        { id: `N-${Date.now()}`, text: `📢 New Review scheduled: ${reviewData.reviewName}`, time: 'Just now', read: false, role: 'student' },
        ...prev.notifications
      ]
    }));
  };

  const updateMarksStatus = (teamId, status) => {
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? { ...t, marks: { ...t.marks, status } } : t)
    }));
  };

  const publishNotice = (noticeObj) => {
    const newNotice = {
      id: `NOTE-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      author: `${data.coordinatorProfile.fullName} (Coordinator)`,
      ...noticeObj
    };
    setData(prev => ({
      ...prev,
      notices: [newNotice, ...prev.notices]
    }));
  };

  const markNotificationRead = (id) => {
    setData(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => n.id === id ? { ...n, read: true } : n)
    }));
  };

  const clearAllNotifications = () => {
    setData(prev => ({ ...prev, notifications: [] }));
  };

  const sendStudentQuery = (queryObj) => {
    const newQuery = {
      id: `QRY-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
      replies: [],
      ...queryObj
    };

    setData(prev => {
      const updatedQueries = [newQuery, ...(prev.studentQueries || [])];
      const targetRoleName = queryObj.targetRole === 'MENTOR' ? 'mentor' : 'coordinator';
      const notificationText = queryObj.targetRole === 'MENTOR'
        ? `❓ New doubt from ${queryObj.studentName} (${queryObj.teamName || 'Team'}): "${queryObj.subject}"`
        : `🏛️ New query from ${queryObj.studentName} (${queryObj.teamName || 'Team'}) for Coordinator: "${queryObj.subject}"`;

      return {
        ...prev,
        studentQueries: updatedQueries,
        notifications: [
          {
            id: `N-${Date.now()}`,
            text: notificationText,
            time: 'Just now',
            read: false,
            role: targetRoleName
          },
          ...prev.notifications
        ]
      };
    });

    return newQuery;
  };

  const replyStudentQuery = (queryId, replyObj) => {
    const newReply = {
      id: `REP-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...replyObj
    };

    setData(prev => {
      const qIndex = (prev.studentQueries || []).findIndex(q => q.id === queryId);
      if (qIndex === -1) return prev;

      const targetQ = prev.studentQueries[qIndex];
      const updatedQ = {
        ...targetQ,
        status: 'ANSWERED',
        replies: [...(targetQ.replies || []), newReply]
      };

      const updatedQueries = [...prev.studentQueries];
      updatedQueries[qIndex] = updatedQ;

      return {
        ...prev,
        studentQueries: updatedQueries,
        notifications: [
          {
            id: `N-${Date.now()}`,
            text: `💬 Reply from ${replyObj.responderName} (${replyObj.responderRole}) on your doubt: "${targetQ.subject}"`,
            time: 'Just now',
            read: false,
            role: 'student'
          },
          ...prev.notifications
        ]
      };
    });
  };

  const updateTeam = (teamId, updatedFields) => {
    setData(prev => {
      const updatedTeams = prev.teams.map(t => {
        if (
          t.id === teamId ||
          t.name === teamId ||
          (t.id && String(t.id).toLowerCase() === String(teamId).toLowerCase()) ||
          (t.alias && String(t.alias).toLowerCase() === String(teamId).toLowerCase())
        ) {
          return { ...t, ...updatedFields };
        }
        return t;
      });
      const updatedData = { ...prev, teams: updatedTeams };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('nexus_academic_data_v9', JSON.stringify(updatedData));
          window.dispatchEvent(new Event('storage'));
        } catch (e) {
          console.error('Error saving updated team:', e);
        }
      }
      return updatedData;
    });
  };

  const resolveStudentQuery = (queryId) => {
    setData(prev => {
      const updatedQueries = (prev.studentQueries || []).map(q => 
        q.id === queryId ? { ...q, status: 'RESOLVED' } : q
      );
      return {
        ...prev,
        studentQueries: updatedQueries
      };
    });
  };

  return (
    <AppContext.Provider value={{
      data,
      updateTeam,
      login,
      demoLogin,
      logout,
      setRole,
      updateStudentProfile,
      createTeam,
      deleteTeam,
      upsertTeamFromServer,
      syncServerTeams,
      getServerSyncEpoch: () => serverSyncEpochRef.current,
      regenerateTeamJoinCode,
      joinTeamByCode,
      sendInvitation,
      respondToInvitation,
      selectMentor,
      setDomainAndTopic,
      addResearchPaper,
      clearResearchPapers,
      setBasePaper,
      respondToMentorRequest,
      addProjectDiaryEntry,
      updateProjectProgress,
      submitProjectProgressUpdate,
      approveProjectProgressUpdate,
      rejectProjectProgressUpdate,
      addComprehensiveReviewDiaryEntry,
      addMentorTaskToTeam,
      updateMentorTaskStatus,
      uploadTeamProjectDocument,
      updateMentorProfile,
      updateReviewerProfile,
      updateCoordinatorProfile,
      submitReviewerMarks,
      submitStudentReviewLog,
      approveStudentReviewLog,
      toggleRegisterLock,
      approveTeamStatus,
      assignMentorToTeam,
      assignReviewerToTeam,
      unassignReviewerFromTeam,
      scheduleReview,
      updateMarksStatus,
      publishNotice,
      markNotificationRead,
      clearAllNotifications,
      sendStudentQuery,
      replyStudentQuery,
      resolveStudentQuery
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
