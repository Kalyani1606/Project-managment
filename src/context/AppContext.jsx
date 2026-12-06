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
    domain: existingTeam?.domain || '',
    domainReason: existingTeam?.domainReason || '',
    projectTitle: serverTeam.projects?.[0]?.title || existingTeam?.projectTitle || '',
    problemStatement: serverTeam.projects?.[0]?.problemStatement || existingTeam?.problemStatement || '',
    shortDescription: serverTeam.projects?.[0]?.abstract || existingTeam?.shortDescription || '',
    currentSemester: serverTeam.semester ? `${serverTeam.semester}th Semester` : (existingTeam?.currentSemester || '6th Semester'),
    members: mappedMembers.length > 0 ? mappedMembers : (existingTeam?.members || []),
    invitations: mappedInvites,
    researchPapers: existingTeam?.researchPapers || [],
    marks: existingTeam?.marks || {
      cia: { teamFormation: 5, mentorSelection: 0, domainSelection: 0, problemIdentification: 0, researchReview: 0, total: 5 },
      endSem: { presentation: 0, finalReport: 0, total: 0 },
      totalMarks: 5,
      status: 'Draft',
    },
  };
}

const AppContext = createContext();

export const initialData = {
  // Authentication state
  currentUser: null, // null when logged out, or user object when logged in
  activeRole: 'student', // 'student' | 'mentor' | 'reviewer' | 'coordinator'
  
  // User profiles per role
  studentProfile: {
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    fullName: 'Alex Vance',
    registerNo: '21BCA042',
    registerNoLocked: true,
    email: 'alex.vance@university.edu',
    phone: '+91 98765 43210',
    department: 'Department of Computer Applications',
    programme: 'B.C.A',
    course: 'Project Work & Viva-Voce',
    semester: '6th Semester',
    academicYear: '2025 - 2026',
    teamId: null
  },

  mentorProfile: {
    fullName: 'Dr. Sarah Jenkins',
    employeeId: 'EMP-8042',
    email: 's.jenkins@university.edu',
    phone: '+91 98450 12345',
    department: 'Department of Computer Science & Engineering',
    designation: 'Professor & Head of AI Supervision Lab',
    areaOfExpertise: 'Artificial Intelligence, Deep Learning, Computer Vision, Cloud Systems'
  },

  reviewerProfile: {
    fullName: 'Prof. Robert Langford',
    employeeId: 'EMP-7109',
    department: 'Department of Information Technology',
    designation: 'Senior Reviewer & Professor',
    email: 'r.langford@university.edu'
  },

  coordinatorProfile: {
    fullName: 'Dr. Marcus Sterling',
    employeeId: 'EMP-1001',
    email: 'm.sterling@university.edu',
    department: 'Department of Computer Applications',
    designation: 'Head of Department & Project Coordinator'
  },

  // Teams list (Unified Canonical Teams Across 6th, 7th & 8th Semesters)
  teams: [
    {
      id: 'TEAM-601',
      alias: 'TEAM-02',
      teamNumber: '601',
      name: 'TEAM-601',
      projectTitle: 'Smart Academic & Project Management Hub',
      problemStatement: 'Manual management of engineering projects leads to submission delays and lack of guide visibility.',
      objectives: '1. Build automated team registration.\n2. Faculty mentor approval workflow.\n3. Digital review diary logging.',
      shortDescription: 'An integrated web portal for automated team formation, project tracking, and mentor evaluations.',
      domain: 'Web Applications & Cloud Platforms',
      domainReason: 'Full-stack engineering expertise.',
      technologies: ['Next.js', 'React', 'TypeScript', 'SQLite', 'Prisma', 'TailwindCSS'],
      expectedOutcome: 'Fully functional academic project evaluation hub.',
      startDate: '2026-08-05',
      expectedCompletionDate: '2026-11-28',
      status: 'In Development',
      currentStage: 'Development',
      progress: 75,
      lastReviewDate: '2026-09-25',
      nextReviewDate: '2026-10-08',
      leaderEmail: '24btice186@gcu.edu.in',
      mentorId: 'MENTOR-02',
      mentorName: 'Prof. Kalyani',
      mentorEmail: 'kalyanivilas990@gcu.edu.in',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-01',
      reviewerName: 'kal',
      currentSemester: '6th Semester',
      members: [
        { name: 'Kalyani', email: '24btice186@gcu.edu.in', phone: '+91 98765 43210', phoneNumber: '+91 98765 43210', regNo: '24BTCE186', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Aman Verma', email: 'aman.verma@engg.college.edu', phone: '+91 98450 99821', phoneNumber: '+91 98450 99821', regNo: '1MS21CS012', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [
        { id: 'TASK-201', description: 'Implement digital diary review modal UI', assignedStudent: 'Kalyani', dateAssigned: '2026-09-25', deadline: '2026-10-04', status: 'In Progress', mentorRemarks: 'Keep clean typography.' }
      ],
      documents: [
        { id: 'DOC-02', title: 'Project Management SRS Document', type: 'SRS', date: '2026-08-25', size: '1.8 MB', url: '#', reviewId: 'Review 01' }
      ],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 19, finalReport: 23, total: 42 },
        totalMarks: 67,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-602',
      alias: 'TEAM-01',
      teamNumber: '602',
      name: 'TEAM-602',
      projectTitle: 'Autonomous Drone Defect Detection using YOLOv9',
      problemStatement: 'Inspecting solar panel arrays manually on large solar farms is hazardous and time-consuming.',
      objectives: '1. Build autonomous drone path planning.\n2. Thermal camera anomaly inference.\n3. Real-time operator dashboard.',
      shortDescription: 'Computer vision pipeline deployed on autonomous drones for thermal anomaly identification.',
      domain: 'Computer Vision & Edge AI',
      domainReason: 'Priya and Aman have published work on Object Detection models.',
      technologies: ['Python', 'PyTorch', 'YOLOv9', 'OpenCV', 'ROS2'],
      expectedOutcome: 'Drone analytics dashboard with real-time thermal anomaly bounding boxes.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-11-30',
      status: 'In Development',
      currentStage: 'Development',
      progress: 68,
      lastReviewDate: '2026-09-30',
      nextReviewDate: '2026-10-07',
      leaderEmail: 'priya.patel@engg.college.edu',
      mentorId: 'MENTOR-01',
      mentorName: 'Dr. Aris Thorne',
      mentorEmail: 'dr.aris@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-02',
      reviewerName: 'Dr. Nalini Patil',
      currentSemester: '6th Semester',
      members: [
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Aman Verma', email: 'aman.verma@engg.college.edu', phone: '+91 98450 99821', phoneNumber: '+91 98450 99821', regNo: '1MS21CS012', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Sneha Rao', email: 'sneha.rao@engg.college.edu', phone: '+91 99001 54322', phoneNumber: '+91 99001 54322', regNo: '1MS21CS099', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [
        { id: 'TASK-101', description: 'Train YOLOv9 model on solar panel thermal dataset', assignedStudent: 'Priya Patel', dateAssigned: '2026-09-30', deadline: '2026-10-07', status: 'In Progress', mentorRemarks: 'Target mAP@0.5 above 90%.' },
        { id: 'TASK-102', description: 'Setup ROS2 node for drone telemetry streaming', assignedStudent: 'Aman Verma', dateAssigned: '2026-09-30', deadline: '2026-10-05', status: 'In Progress', mentorRemarks: 'Ensure low latency web socket stream.' }
      ],
      documents: [
        { id: 'DOC-01', title: 'Thermal Anomaly Detection System Architecture', type: 'SRS', date: '2026-08-20', size: '2.4 MB', url: '#', reviewId: 'Review 01' }
      ],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 18, finalReport: 22, total: 40 },
        totalMarks: 65,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-603',
      teamNumber: '603',
      name: 'CodeCrafters Alpha',
      projectTitle: 'MedScan AI: Automated Radiology Triage System',
      problemStatement: 'High clinical backlog in emergency triage due to manual chest X-ray review bottlenecks.',
      objectives: '1. Fast DICOM triage pipeline.\n2. CheXNet deep learning inference under 2 seconds.\n3. Doctor dashboard for triage priority.',
      shortDescription: 'AI-assisted chest radiography triage platform prioritizing acute findings for emergency radiologists.',
      domain: 'AI / Healthcare',
      domainReason: 'Biomedical image processing and clinical workflow integration.',
      technologies: ['Python', 'PyTorch', 'FastAPI', 'React', 'Docker'],
      expectedOutcome: 'Working prototype desktop and web interface for automated radiography triage.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-11-20',
      status: 'In Development',
      currentStage: 'Development',
      progress: 62,
      lastReviewDate: '2026-09-28',
      nextReviewDate: '2026-10-08',
      leaderEmail: 'aman.verma@engg.college.edu',
      mentorId: 'MENTOR-03',
      mentorName: 'Prof. Sunita Menon',
      mentorEmail: 'prof.sunita@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-03',
      reviewerName: 'Prof. Robert Langford',
      currentSemester: '6th Semester',
      members: [
        { name: 'Aman Verma', email: 'aman.verma@engg.college.edu', phone: '+91 98450 99821', phoneNumber: '+91 98450 99821', regNo: '1MS21CS012', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 4, total: 24 },
        endSem: { presentation: 17, finalReport: 20, total: 37 },
        totalMarks: 61,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-604',
      teamNumber: '604',
      name: 'AeroDefect AI',
      projectTitle: 'Autonomous Aircraft Fuselage Rivet Defect Scanning',
      problemStatement: 'Manual visual inspection of commercial aircraft fuselage rivets is prone to human fatigue.',
      objectives: '1. High-resolution surface scanning crawler.\n2. Computer vision crack & shear detection.\n3. FAA compliance audit report generation.',
      shortDescription: 'Crawler robot with edge vision scanning aircraft fuselage rivets for stress micro-fractures.',
      domain: 'Computer Vision & Robotics',
      domainReason: 'Aviation safety robotics and non-destructive testing.',
      technologies: ['C++', 'OpenCV', 'ROS2', 'Raspberry Pi', 'Python'],
      expectedOutcome: 'Functional crawler prototype with automated inspection heatmaps.',
      startDate: '2026-08-10',
      expectedCompletionDate: '2026-11-25',
      status: 'In Development',
      currentStage: 'Development',
      progress: 60,
      lastReviewDate: '2026-09-25',
      nextReviewDate: '2026-10-09',
      leaderEmail: 'kiran.kumar@engg.college.edu',
      mentorId: 'MENTOR-01',
      mentorName: 'Dr. Aris Thorne',
      mentorEmail: 'dr.aris@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-02',
      reviewerName: 'Dr. Nalini Patil',
      currentSemester: '6th Semester',
      members: [
        { name: 'Kiran Kumar', email: 'kiran.kumar@engg.college.edu', phone: '+91 98451 22341', phoneNumber: '+91 98451 22341', regNo: '1MS21IS034', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 18, finalReport: 21, total: 39 },
        totalMarks: 64,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-701',
      teamNumber: '701',
      name: 'EV-PowerPulse',
      projectTitle: 'Smart Micro-Grid Energy Load Forecasting & Dynamic EV Charging',
      problemStatement: 'Uncoordinated EV charging overloads campus transformers during peak afternoon lecture hours.',
      objectives: '1. Real-time transformer load forecasting using LSTMs.\n2. Dynamic priority queuing for EV charging stalls.\n3. Solar PV generation balancing.',
      shortDescription: 'Smart campus EV charging scheduler balancing transformer capacity with rooftop solar output.',
      domain: 'CleanTech & Smart Grid',
      domainReason: 'Clean tech sustainability project with embedded hardware integration.',
      technologies: ['Python', 'FastAPI', 'MQTT', 'InfluxDB', 'Next.js', 'PyTorch'],
      expectedOutcome: 'Campus charging station management software with real-time grid telemetry.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-11-20',
      status: 'In Development',
      currentStage: 'System Design',
      progress: 64,
      lastReviewDate: '2026-09-24',
      nextReviewDate: '2026-10-10',
      leaderEmail: 'priya.patel@engg.college.edu',
      mentorId: 'MENTOR-04',
      mentorName: 'Dr. Rajesh Iyer',
      mentorEmail: 'dr.rajesh@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-03',
      reviewerName: 'Prof. Robert Langford',
      currentSemester: '7th Semester',
      members: [
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 18, finalReport: 22, total: 40 },
        totalMarks: 65,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-702',
      teamNumber: '702',
      name: 'SolarLedger Microgrid',
      projectTitle: 'Decentralized Peer-to-Peer Rooftop Solar Power Trading',
      problemStatement: 'Distributed solar rooftop producers face high transaction friction and grid instability when selling surplus power.',
      objectives: '1. Create private ledger smart contracts for peer-to-peer kWh settlement.\n2. Deploy IoT energy meters with automated cutoff relays.\n3. Integrate predictive solar forecast.',
      shortDescription: 'Decentralized peer-to-peer campus energy distribution system balancing dynamic battery storage with automated smart contracts.',
      domain: 'Blockchain & CleanTech',
      domainReason: 'Clean tech sustainability project with embedded hardware integration.',
      technologies: ['Solidity', 'Polygon', 'Node.js', 'MQTT', 'ESP32', 'Next.js'],
      expectedOutcome: 'Campus pilot prototype enabling 10 student labs to bid and consume decentralized green energy.',
      startDate: '2026-08-10',
      expectedCompletionDate: '2026-11-20',
      status: 'In Development',
      currentStage: 'Development',
      progress: 62,
      lastReviewDate: '2026-09-25',
      nextReviewDate: '2026-10-09',
      leaderEmail: 'aman.verma@engg.college.edu',
      mentorId: 'MENTOR-05',
      mentorName: 'Prof. Devika Nair',
      mentorEmail: 'prof.devika@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-02',
      reviewerName: 'Dr. Nalini Patil',
      currentSemester: '7th Semester',
      members: [
        { name: 'Aman Verma', email: 'aman.verma@engg.college.edu', phone: '+91 98450 99821', phoneNumber: '+91 98450 99821', regNo: '1MS21CS012', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Sneha Rao', email: 'sneha.rao@engg.college.edu', phone: '+91 99001 54322', phoneNumber: '+91 99001 54322', regNo: '1MS21CS099', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 4, total: 24 },
        endSem: { presentation: 17, finalReport: 20, total: 37 },
        totalMarks: 61,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-703',
      teamNumber: '703',
      name: 'CyberVanguard',
      projectTitle: 'AI-Powered Adaptive Honeynet for Zero-Day Threat Mitigation',
      problemStatement: 'Conventional intrusion detection systems fail against low-and-slow zero-day payload executions.',
      objectives: '1. Dynamic honeypot container instantiation.\n2. LLM-based behavioral payload analysis.\n3. Automated IP firewall blacklisting orchestration.',
      shortDescription: 'Autonomous cyber defense mesh dynamically trapping malicious network scanners in isolated sandbox containers.',
      domain: 'Cybersecurity & Threat Intel',
      domainReason: 'Network security and offensive-defensive cyber operations.',
      technologies: ['Rust', 'Python', 'Docker', 'eBPF', 'FastAPI', 'Elasticsearch'],
      expectedOutcome: 'Live honeynet telemetry dashboard analyzing real attack signatures.',
      startDate: '2026-08-05',
      expectedCompletionDate: '2026-11-28',
      status: 'In Development',
      currentStage: 'Prototype Testing',
      progress: 66,
      lastReviewDate: '2026-09-26',
      nextReviewDate: '2026-10-10',
      leaderEmail: 'rahul.sharma@engg.college.edu',
      mentorId: 'MENTOR-03',
      mentorName: 'Prof. Sunita Menon',
      mentorEmail: 'prof.sunita@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-03',
      reviewerName: 'Prof. Robert Langford',
      currentSemester: '7th Semester',
      members: [
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Kiran Kumar', email: 'kiran.kumar@engg.college.edu', phone: '+91 98451 22341', phoneNumber: '+91 98451 22341', regNo: '1MS21IS034', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 19, finalReport: 22, total: 41 },
        totalMarks: 66,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-704',
      teamNumber: '704',
      name: 'EdgeRobotics Lab',
      projectTitle: 'Autonomous Warehouse Mobile Robots with SLAM Navigation',
      problemStatement: 'E-commerce fulfillment centers experience throughput loss due to rigid automated guided vehicles (AGVs).',
      objectives: '1. Visual LiDAR SLAM mapping.\n2. Decentralized collision avoidance protocol.\n3. Autonomous pallet docking.',
      shortDescription: 'Mobile robot fleet navigating dynamic warehouse environments with distributed spatial mapping.',
      domain: 'Robotics & Edge Computing',
      domainReason: 'Autonomous vehicle systems and industrial robotics.',
      technologies: ['ROS2', 'C++', 'Python', 'Nvidia Isaac SIM', 'Nav2'],
      expectedOutcome: 'Multi-robot indoor navigation demo with simulated pallet picking.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-11-30',
      status: 'In Development',
      currentStage: 'System Architecture',
      progress: 60,
      lastReviewDate: '2026-09-22',
      nextReviewDate: '2026-10-08',
      leaderEmail: 'aman.verma@engg.college.edu',
      mentorId: 'MENTOR-04',
      mentorName: 'Dr. Rajesh Iyer',
      mentorEmail: 'dr.rajesh@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-02',
      reviewerName: 'Dr. Nalini Patil',
      currentSemester: '7th Semester',
      members: [
        { name: 'Aman Verma', email: 'aman.verma@engg.college.edu', phone: '+91 98450 99821', phoneNumber: '+91 98450 99821', regNo: '1MS21CS012', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 4, total: 24 },
        endSem: { presentation: 18, finalReport: 20, total: 38 },
        totalMarks: 62,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-801',
      teamNumber: '801',
      name: 'CyberTrust Protocols',
      projectTitle: 'Decentralized Verifiable Credentials for Academic Records',
      problemStatement: 'Fraudulent paper marksheets and cumbersome university transcript verification cycles.',
      objectives: '1. W3C compliant Verifiable Credentials on Polygon.\n2. Zero-Knowledge Proofs for GPA range verification without disclosing full marks.\n3. Instant employer verification QR portal.',
      shortDescription: 'Decentralized university transcript issuance system using Zero-Knowledge cryptography and Polygon DID.',
      domain: 'Blockchain & Cybersecurity',
      domainReason: 'Identity protocols and cryptography.',
      technologies: ['Solidity', 'Polygon ID', 'Next.js', 'Ethers.js', 'ZKP', 'Node.js'],
      expectedOutcome: 'Working academic credential issuance and verification portal.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-12-10',
      status: 'Final Submission',
      currentStage: 'Final Presentation',
      progress: 90,
      lastReviewDate: '2026-09-29',
      nextReviewDate: '2026-10-12',
      leaderEmail: 'rahul.sharma@engg.college.edu',
      mentorId: 'MENTOR-03',
      mentorName: 'Prof. Sunita Menon',
      mentorEmail: 'prof.sunita@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-01',
      reviewerName: 'kal',
      currentSemester: '8th Semester',
      members: [
        { name: 'Rahul Sharma', email: 'rahul.sharma@engg.college.edu', phone: '+91 98860 12944', phoneNumber: '+91 98860 12944', regNo: '1MS21CS078', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 20, finalReport: 24, total: 44 },
        totalMarks: 69,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-802',
      teamNumber: '802',
      name: 'Quantum Shield',
      projectTitle: 'Quantum-Safe Hybrid Encryption Suite for Enterprise Healthcare',
      problemStatement: 'Harvest-now-decrypt-later attacks threaten long-term patient genomic and clinical records.',
      objectives: '1. Implement NIST FIPS 203 Kyber-1024 Post-Quantum key exchange.\n2. Hybrid TLS 1.3 wrapper.\n3. Benchmark encryption throughput on hospital DICOM PAC servers.',
      shortDescription: 'Post-Quantum cryptography suite securing enterprise hospital data against quantum decryption.',
      domain: 'Post-Quantum Cryptography & Healthcare',
      domainReason: 'Quantum-safe cryptographic primitives and healthcare compliance.',
      technologies: ['C++20', 'Python', 'Kyber-1024', 'OpenSSL', 'Rust', 'FastAPI'],
      expectedOutcome: 'Enterprise cryptographic library with hospital PACS server integration benchmarks.',
      startDate: '2026-08-01',
      expectedCompletionDate: '2026-12-10',
      status: 'Final Submission',
      currentStage: 'Final Presentation',
      progress: 94,
      lastReviewDate: '2026-09-30',
      nextReviewDate: '2026-10-14',
      leaderEmail: 'sneha.rao@engg.college.edu',
      mentorId: 'MENTOR-01',
      mentorName: 'Dr. Aris Thorne',
      mentorEmail: 'dr.aris@engg.college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-01',
      reviewerName: 'kal',
      currentSemester: '8th Semester',
      members: [
        { name: 'Sneha Rao', email: 'sneha.rao@engg.college.edu', phone: '+91 99001 54322', phoneNumber: '+91 99001 54322', regNo: '1MS21CS099', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Kiran Kumar', email: 'kiran.kumar@engg.college.edu', phone: '+91 98451 22341', phoneNumber: '+91 98451 22341', regNo: '1MS21IS034', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 20, finalReport: 25, total: 45 },
        totalMarks: 70,
        status: 'Approved'
      }
    },
    {
      id: 'TEAM-803',
      teamNumber: '803',
      name: 'GridPulse AI',
      projectTitle: 'Smart Micro-Grid Energy Load Forecasting using Graph Neural Networks',
      problemStatement: 'Traditional time-series models fail to capture spatial energy transfer correlations across interconnected micro-grids.',
      objectives: '1. Spatio-temporal Graph Neural Network architecture.\n2. Multi-node edge inference on sub-stations.\n3. Peak load automated demand-response triggers.',
      shortDescription: 'Graph Neural Network predicting multi-nodal campus microgrid energy demand with 96.4% precision.',
      domain: 'CleanTech & Spatial AI',
      domainReason: 'Clean tech spatial energy models.',
      technologies: ['PyTorch Geometric', 'Python', 'InfluxDB', 'Grafana', 'Docker'],
      expectedOutcome: 'Real-time telemetry dashboard forecasting micro-grid load with sub-1% MAPE error.',
      startDate: '2026-08-05',
      expectedCompletionDate: '2026-12-12',
      status: 'Final Submission',
      currentStage: 'Final Presentation',
      progress: 92,
      lastReviewDate: '2026-09-28',
      nextReviewDate: '2026-10-15',
      leaderEmail: '24btice186@gcu.edu.in',
      mentorId: 'MENTOR-06',
      mentorName: 'Dr. Marcus Sterling',
      mentorEmail: 'coordinator@college.edu',
      mentorStatus: 'Accepted',
      reviewerId: 'REV-01',
      reviewerName: 'kal',
      currentSemester: '8th Semester',
      members: [
        { name: 'Kalyani', email: '24btice186@gcu.edu.in', phone: '+91 98765 43210', phoneNumber: '+91 98765 43210', regNo: '24BTCE186', role: 'Team Leader', status: 'Accepted', attendanceRate: '100%' },
        { name: 'Priya Patel', email: 'priya.patel@engg.college.edu', phone: '+91 97410 65839', phoneNumber: '+91 97410 65839', regNo: '1MS21CS045', role: 'Team Member', status: 'Accepted', attendanceRate: '100%' }
      ],
      tasks: [],
      documents: [],
      invitations: [],
      researchPapers: [],
      marks: {
        cia: { teamFormation: 5, mentorSelection: 5, domainSelection: 5, problemIdentification: 5, researchReview: 5, total: 25 },
        endSem: { presentation: 19, finalReport: 24, total: 43 },
        totalMarks: 68,
        status: 'Approved'
      }
    }
  ],

  // Mentors list
  mentors: [
    { id: 'MENTOR-01', name: 'Dr. Aris Thorne', email: 'dr.aris@engg.college.edu', department: 'Computer Science & Engineering', designation: 'Professor & Head of AI Lab', maxTeams: 5, assignedTeamsCount: 3, expertise: ['Artificial Intelligence', 'Deep Learning', 'Computer Vision', 'Neural Networks'] },
    { id: 'MENTOR-02', name: 'Prof. Kalyani', email: 'kalyanivilas990@gcu.edu.in', department: 'Computer Science & Engineering', designation: 'Assistant Professor', maxTeams: 5, assignedTeamsCount: 1, expertise: ['Project Mentorship', 'Software Engineering', 'Web Technologies', 'Database Systems'] },
    { id: 'MENTOR-03', name: 'Prof. Sunita Menon', email: 'prof.sunita@engg.college.edu', department: 'Computer Science & Engineering', designation: 'Associate Professor', maxTeams: 5, assignedTeamsCount: 3, expertise: ['Full Stack Web Systems', 'Cloud Computing', 'Distributed Systems', 'Microservices'] },
    { id: 'MENTOR-04', name: 'Dr. Rajesh Iyer', email: 'dr.rajesh@engg.college.edu', department: 'Information Science & Engineering', designation: 'Professor', maxTeams: 5, assignedTeamsCount: 2, expertise: ['Internet of Things (IoT)', 'Embedded Systems', 'Edge Computing', 'Smart Sensors'] },
    { id: 'MENTOR-05', name: 'Prof. Devika Nair', email: 'prof.devika@engg.college.edu', department: 'Cybersecurity & Systems', designation: 'Assistant Professor', maxTeams: 5, assignedTeamsCount: 1, expertise: ['Network Security', 'Blockchain', 'Cryptography', 'Ethical Hacking'] },
    { id: 'MENTOR-06', name: 'Dr. Marcus Sterling', email: 'coordinator@college.edu', department: 'Computer Science & Engineering', designation: 'Head of Department & Project Coordinator', maxTeams: 5, assignedTeamsCount: 1, expertise: ['Academic Leadership', 'Software Engineering', 'Cloud Platforms'] }
  ],

  // Reviewers list
  reviewers: [
    { id: 'REV-01', name: 'kal', email: '455btit@gcu.edu.in', department: 'Computer Science & Engineering', designation: 'External Reviewer', assignedTeams: ['TEAM-601', 'TEAM-801', 'TEAM-802', 'TEAM-803'] },
    { id: 'REV-02', name: 'Dr. Nalini Patil', email: 'reviewer@college.edu', department: 'Computer Science & Engineering', designation: 'External Reviewer', assignedTeams: ['TEAM-602', 'TEAM-604', 'TEAM-702', 'TEAM-704'] },
    { id: 'REV-03', name: 'Prof. Robert Langford', email: 'robert.langford@review.college.edu', department: 'Information Technology', designation: 'Senior Reviewer', assignedTeams: ['TEAM-603', 'TEAM-701', 'TEAM-703'] }
  ],

  // Private Project Diary entries
  projectDiary: [
    {
      id: 'DIARY-04',
      teamId: 'TEAM-01',
      teamName: 'CodeCrafters Alpha',
      reviewNumber: 'Review 04',
      date: '2026-09-30',
      studentsPresent: ['Alex Vance', 'David Miller', 'Elena Rostova', 'Siddharth Rao'],
      attendanceMap: {
        'Alex Vance': 'Present',
        'David Miller': 'Present',
        'Elena Rostova': 'Present',
        'Siddharth Rao': 'Present'
      },
      workCompleted: 'Students completed the login system and connected the project PostgreSQL database.',
      workDemonstrated: 'Students demonstrated registration, JWT login, and role-based authentication.',
      progressPercent: 65,
      stage: 'Development',
      problemsFaced: 'Students are facing issues with API response handling and exception catching during model inference.',
      mentorObservations: 'The authentication module is working properly, but API error handling needs immediate improvement.',
      mentorFeedback: 'Complete the main doctor triage dashboard and improve API error handling before the next review.',
      improvementsSuggested: 'Implement standardized JSON error responses and retry logic for DICOM file processing.',
      tasksGivenList: [
        { task: 'Complete dashboard', student: 'Alex Vance', deadline: '2026-10-07' },
        { task: 'Fix API issues', student: 'David Miller', deadline: '2026-10-05' },
        { task: 'Add validation', student: 'Elena Rostova', deadline: '2026-10-06' },
        { task: 'Update GitHub repository', student: 'Siddharth Rao', deadline: '2026-10-07' }
      ],
      nextReviewDate: '2026-10-07',
      remarks: 'Team is showing steady progress and maintaining clean code structure.',
      mentorName: 'Dr. Sarah Jenkins'
    },
    {
      id: 'DIARY-03',
      teamId: 'TEAM-01',
      teamName: 'CodeCrafters Alpha',
      reviewNumber: 'Review 03',
      date: '2026-09-15',
      studentsPresent: ['Alex Vance', 'David Miller', 'Siddharth Rao'],
      attendanceMap: {
        'Alex Vance': 'Present',
        'David Miller': 'Present',
        'Elena Rostova': 'Absent',
        'Siddharth Rao': 'Present'
      },
      workCompleted: 'PyTorch deep learning model trained on CheXNet dataset with 94.2% sensitivity.',
      workDemonstrated: 'Demonstrated model inference on 20 sample test X-ray DICOM images.',
      progressPercent: 45,
      stage: 'Development',
      problemsFaced: 'Training time was high due to GPU memory constraints.',
      mentorObservations: 'Model accuracy is satisfactory. Focus now shifts to full-stack integration.',
      mentorFeedback: 'Prepare API endpoints for backend integration.',
      improvementsSuggested: 'Quantize PyTorch model weights to reduce RAM memory footprint.',
      tasksGivenList: [
        { task: 'Setup FastAPI REST endpoints', student: 'David Miller', deadline: '2026-09-22' },
        { task: 'Create database schema', student: 'Alex Vance', deadline: '2026-09-22' }
      ],
      nextReviewDate: '2026-09-30',
      remarks: 'Elena Rostova was absent with prior leave permission.',
      mentorName: 'Dr. Sarah Jenkins'
    },
    {
      id: 'DIARY-02',
      teamId: 'TEAM-01',
      teamName: 'CodeCrafters Alpha',
      reviewNumber: 'Review 02',
      date: '2026-08-25',
      studentsPresent: ['Alex Vance', 'David Miller', 'Elena Rostova', 'Siddharth Rao'],
      attendanceMap: {
        'Alex Vance': 'Present',
        'David Miller': 'Present',
        'Elena Rostova': 'Present',
        'Siddharth Rao': 'Present'
      },
      workCompleted: 'Completed literature survey of 8 research papers and finalized SRS document.',
      workDemonstrated: 'Presented system architecture diagram and database ER diagram.',
      progressPercent: 25,
      stage: 'Research & SRS',
      problemsFaced: 'Selecting appropriate cloud storage for heavy DICOM files.',
      mentorObservations: 'Comprehensive literature survey. Architecture diagram is well structured.',
      mentorFeedback: 'Approved SRS and system architecture. Proceed to dataset preparation.',
      improvementsSuggested: 'Consider using MinIO local object storage for DICOM files.',
      tasksGivenList: [
        { task: 'Download CheXNet dataset', student: 'Elena Rostova', deadline: '2026-09-01' }
      ],
      nextReviewDate: '2026-09-15',
      remarks: 'SRS approved officially.',
      mentorName: 'Dr. Sarah Jenkins'
    },
    {
      id: 'DIARY-01',
      teamId: 'TEAM-01',
      teamName: 'CodeCrafters Alpha',
      reviewNumber: 'Review 01',
      date: '2026-08-10',
      studentsPresent: ['Alex Vance', 'David Miller', 'Elena Rostova', 'Siddharth Rao'],
      attendanceMap: {
        'Alex Vance': 'Present',
        'David Miller': 'Present',
        'Elena Rostova': 'Present',
        'Siddharth Rao': 'Present'
      },
      workCompleted: 'Team formation and project domain finalization.',
      workDemonstrated: 'Project proposal presentation deck.',
      progressPercent: 10,
      stage: 'Project Selection',
      problemsFaced: 'Narrowing down domain scope to pulmonary radiology.',
      mentorObservations: 'Good initiative and high domain enthusiasm.',
      mentorFeedback: 'Proposal accepted. Begin literature review immediately.',
      improvementsSuggested: 'Refine problem statement to highlight triage speed metrics.',
      tasksGivenList: [
        { task: 'Submit literature review draft', student: 'Alex Vance', deadline: '2026-08-20' }
      ],
      nextReviewDate: '2026-08-25',
      remarks: 'Project topic officially approved by mentor.',
      mentorName: 'Dr. Sarah Jenkins'
    }
  ],

  // Review Evaluation Rubric Parameters
  rubricParameters: [
    { key: 'problemUnderstanding', label: 'Problem Understanding & Scope', maxMarks: 10 },
    { key: 'literatureReview', label: 'Literature Review & Paper Survey', maxMarks: 10 },
    { key: 'technicalKnowledge', label: 'Technical Knowledge & Design', maxMarks: 10 },
    { key: 'progress', label: 'Progress & Execution Consistency', maxMarks: 10 },
    { key: 'presentation', label: 'Presentation & Q/A Performance', maxMarks: 10 }
  ],

  // Evaluation Marks recorded by Reviewers
  evaluations: [
    { id: 'EVAL-01', teamId: 'TEAM-01', teamName: 'Neural Vision Squad', reviewerName: 'Prof. Robert Langford', reviewNumber: 'CIA Review 1', date: '2026-09-30', marks: { problemUnderstanding: 9, literatureReview: 8, technicalKnowledge: 9, progress: 8, presentation: 9 }, totalMarks: 43, status: 'Verified' },
    { id: 'EVAL-02', teamId: 'TEAM-03', teamName: 'CodeCrafters Alpha', reviewerName: 'Dr. Emily Watson', reviewNumber: 'CIA Review 1', date: '2026-09-28', marks: { problemUnderstanding: 10, literatureReview: 9, technicalKnowledge: 10, progress: 9, presentation: 10 }, totalMarks: 48, status: 'Finalized' },
    { id: 'EVAL-03', teamId: 'TEAM-06', teamName: 'DataForge Alpha', reviewerName: 'Prof. Robert Langford', reviewNumber: 'CIA Review 1', date: '2026-09-27', marks: { problemUnderstanding: 8, literatureReview: 8, technicalKnowledge: 7, progress: 7, presentation: 8 }, totalMarks: 38, status: 'Draft' }
  ],

  // Scheduled Reviews
  reviews: [
    { id: 'REV-SCH-01', title: 'CIA Review 2 — 6th Semester', date: '2026-10-20', time: '10:00 AM', venue: 'Seminar Hall 2', semester: '6th Semester', teams: ['TEAM-01', 'TEAM-02', 'TEAM-03'], reviewer: 'Prof. Robert Langford', status: 'Upcoming' },
    { id: 'REV-SCH-02', title: 'Progress Demo — 7th Semester', date: '2026-10-25', time: '02:00 PM', venue: 'Lab Block A — Room 301', semester: '7th Semester', teams: ['TEAM-06', 'TEAM-07', 'TEAM-09'], reviewer: 'Dr. Emily Watson', status: 'Upcoming' },
    { id: 'REV-SCH-03', title: 'Final Viva — 8th Semester', date: '2026-11-05', time: '09:00 AM', venue: 'Conference Hall', semester: '8th Semester', teams: ['TEAM-10', 'TEAM-11', 'TEAM-12'], reviewer: 'Prof. Robert Langford', status: 'Upcoming' }
  ],

  // Coordinator Notice Board
  notices: [
    { id: 'NOTE-01', title: '📢 6th Semester Research Paper & Topic Finalization Deadline', date: '2025-09-08', author: 'Dr. Marcus Sterling (Coordinator)', priority: 'high', content: 'All 6th Semester teams must complete domain selection, problem statement, and 5 research paper entries by September 25th, 2025.' },
    { id: 'NOTE-02', title: '📅 CIA Presentation & Evaluation Schedule Released', date: '2025-09-05', author: 'Dr. Marcus Sterling (Coordinator)', priority: 'normal', content: 'The 6th Semester CIA Review will be held on October 20th, 2025 in Seminar Hall 2. Check your review schedule tab for venue details.' },
    { id: 'NOTE-03', title: '📄 Official E-Report & PPT Templates Uploaded', date: '2025-09-01', author: 'Dr. Marcus Sterling (Coordinator)', priority: 'normal', content: 'Official project report layout templates and presentation slides have been updated in the Resources & Templates section.' }
  ],

  // System Notifications
  notifications: [],

  // Official Templates
  templates: [
    { id: 'T-01', name: 'Official 6th Sem Structured E-Report Format', type: 'PDF / Document Guide', size: '1.2 MB', updated: 'Sep 01, 2025', url: '#' },
    { id: 'T-02', name: 'Official Mid-Semester Presentation Deck (.pptx)', type: 'PowerPoint Template', size: '3.4 MB', updated: 'Sep 01, 2025', url: '#' }
  ],

  // Student Doubts & Queries
  studentQueries: [
    {
      id: 'QRY-101',
      studentName: 'Kalyani',
      studentEmail: '24btice186@gcu.edu.in',
      studentPhone: '+91 98765 43210',
      teamId: 'TEAM-02',
      teamName: 'InnovateX Team',
      semester: '6th Semester',
      targetRole: 'MENTOR',
      targetName: 'Kalyani',
      category: 'Research & Literature Survey',
      subject: 'Clarification regarding Phase 1 Literature Survey formatting',
      message: 'Hello Professor, our team has shortlisted 5 IEEE papers for the capstone hub. Do we need to summarize the methodology section separately for each paper in the review diary?',
      status: 'ANSWERED',
      createdAt: '2026-10-10T09:30:00.000Z',
      replies: [
        {
          id: 'REP-101',
          responderName: 'Kalyani',
          responderRole: 'Faculty Mentor',
          message: 'Yes, please summarize each paper with problem statement, methodology, and key limitations in the project diary table before our weekly review.',
          createdAt: '2026-10-10T14:15:00.000Z',
        }
      ]
    },
    {
      id: 'QRY-102',
      studentName: 'Priya Patel',
      studentEmail: 'priya.patel@engg.college.edu',
      studentPhone: '+91 97410 65839',
      teamId: 'TEAM-01',
      teamName: 'Neural Vision Squad',
      semester: '6th Semester',
      targetRole: 'COORDINATOR',
      targetName: 'Dr. Marcus Sterling',
      category: 'Review Schedule & Guidelines',
      subject: 'Query on CIA Review 2 Schedule & Hardware Demonstration',
      message: 'Respected Coordinator, our autonomous drone prototype requires an outdoor flight demo. Can we present a live recorded video during the Seminar Hall 2 presentation?',
      status: 'PENDING',
      createdAt: '2026-10-11T11:00:00.000Z',
      replies: []
    }
  ]
};

export const AppProvider = ({ children }) => {
  const [data, setData] = useState(initialData);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Clear old legacy cache keys that caused persistent stale display
    localStorage.removeItem('nexus_academic_data_save');
    localStorage.removeItem('nexus_academic_data_v3');
    localStorage.removeItem('nexus_academic_data_v4');
    const saved = localStorage.getItem('nexus_academic_data_v6');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hasSem7 = parsed.teams?.some(t => t.currentSemester === '7th Semester');
        const hasSem8 = parsed.teams?.some(t => t.currentSemester === '8th Semester');
        if (!hasSem7 || !hasSem8) {
          const missingTeams = initialData.teams.filter(
            it => !parsed.teams?.some(pt => pt.id === it.id)
          );
          parsed.teams = [...(parsed.teams || []), ...missingTeams];
        }
        if (!parsed.studentQueries || parsed.studentQueries.length === 0) {
          parsed.studentQueries = initialData.studentQueries;
        }
        parsed.teams = ensureTeamsHaveJoinCodes(parsed.teams || initialData.teams);
        setData(parsed);
      } catch (e) {
        setData({ ...initialData, teams: ensureTeamsHaveJoinCodes(initialData.teams) });
      }
    } else {
      setData({ ...initialData, teams: ensureTeamsHaveJoinCodes(initialData.teams) });
    }
    setIsLoaded(true);
  }, []);

  // Multi-tab real-time sync
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'nexus_academic_data_v6' && e.newValue) {
        try {
          const updated = JSON.parse(e.newValue);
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
    if (isLoaded) {
      localStorage.setItem('nexus_academic_data_v6', JSON.stringify(data));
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

  const syncServerTeams = (serverTeams = [], activeUserEmail = '') => {
    if (!Array.isArray(serverTeams)) return;
    const cleanEmail = String(activeUserEmail || '').trim().toLowerCase();
    setData(prev => {
      const serverIds = new Set(serverTeams.map(st => st.id));
      let nextTeams = (prev.teams || []).filter(t => {
        if (!t.dbId) return true;
        if (serverIds.has(t.dbId)) return true;
        if (!cleanEmail) return false;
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
    const newDoc = {
      id: `DOC-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      url: '#',
      ...docObj
    };
    setData(prev => ({
      ...prev,
      teams: prev.teams.map(t => t.id === teamId ? { ...t, documents: [...(t.documents || []), newDoc] } : t)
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
          localStorage.setItem('nexus_academic_data_v6', JSON.stringify(updatedData));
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
