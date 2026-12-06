import { prisma } from "@/lib/prisma";
import {
  formatAssignedTeamId,
  generateTeamJoinCode,
  getNextTeamSequenceInfo,
  getTeamSequenceNumber,
  parseTeamSequenceFromLabel,
} from "@/lib/teamCode";

export const TEAM_DETAIL_INCLUDE = {
  creator: {
    include: { studentProfile: true },
  },
  members: {
    include: {
      user: {
        include: { studentProfile: true },
      },
    },
  },
  invitations: {
    include: {
      receiver: {
        include: { studentProfile: true },
      },
    },
  },
  projects: {
    include: {
      guideRequests: {
        include: {
          teacher: {
            include: { user: true },
          },
        },
        orderBy: { createdAt: "desc" as const },
      },
    },
    orderBy: { createdAt: "desc" as const },
  },
  reviewAssignments: {
    include: {
      reviewer: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { assignedAt: "desc" as const },
  },
} as const;

export async function generateNextDbTeamId(year = new Date().getFullYear()) {
  const allTeams = await prisma.team.findMany({
    select: { id: true, teamName: true },
    orderBy: { createdAt: "asc" },
  });
  return getNextTeamSequenceInfo(allTeams, year);
}

export async function generateUniqueDbTeamJoinCode(): Promise<string> {
  const existing = await prisma.team.findMany({
    where: { joinCode: { not: null } },
    select: { joinCode: true },
  });
  return generateTeamJoinCode(existing.map((t) => t.joinCode));
}

export async function ensureTeamJoinCode(team: { id: string; joinCode?: string | null }): Promise<string> {
  if (team.joinCode) return team.joinCode;
  const joinCode = await generateUniqueDbTeamJoinCode();
  await prisma.team.update({
    where: { id: team.id },
    data: { joinCode },
  });
  return joinCode;
}

export async function findTeamByKey(teamKey: string) {
  const cleanKey = String(teamKey || "").trim();
  if (!cleanKey) return null;

  const byId = await prisma.team.findUnique({
    where: { id: cleanKey },
    include: TEAM_DETAIL_INCLUDE,
  });
  if (byId) return byId;

  return prisma.team.findFirst({
    where: {
      teamName: {
        equals: cleanKey,
        mode: "insensitive",
      },
    },
    include: TEAM_DETAIL_INCLUDE,
  });
}

export function formatTeamPayload(team: any) {
  const latestProject = Array.isArray(team.projects) ? team.projects[0] : null;
  const guideRequests = latestProject?.guideRequests || [];
  const acceptedGuide = guideRequests.find((g: any) => g.status === "ACCEPTED");
  const pendingGuide = guideRequests.find((g: any) => g.status === "PENDING");
  const activeGuide = acceptedGuide || pendingGuide || null;

  const latestReviewAssignment = Array.isArray(team.reviewAssignments)
    ? team.reviewAssignments[0]
    : null;

  const mentorName = activeGuide?.teacher?.user?.name || null;
  const mentorEmail = activeGuide?.teacher?.user?.email || null;
  const mentorStatus = acceptedGuide
    ? "Accepted"
    : pendingGuide
    ? "Pending"
    : null;

  const reviewerName = latestReviewAssignment?.reviewer?.name || null;

  const explicitSeq = parseTeamSequenceFromLabel(team.teamName);
  const sequenceNumber =
    explicitSeq ||
    (team.teamName && team.id ? parseInt(getTeamSequenceNumber(team), 10) : undefined);

  const formattedAssignedId = formatAssignedTeamId(
    {
      ...team,
      sequenceNumber,
      mentorName,
      mentorStatus,
      reviewerName,
    },
    {
      mentorName: mentorStatus === "Accepted" ? mentorName : "",
      reviewerName: reviewerName || "",
    }
  );

  return {
    id: team.id,
    teamName: team.teamName,
    sequenceNumber,
    assignedTeamId: formattedAssignedId,
    joinCode: team.joinCode || null,
    semester: team.semester,
    creatorId: team.creatorId,
    creatorName: team.creator?.name || "Team Leader",
    creatorEmail: team.creator?.email || null,
    leaderEmail: team.creator?.email || null,
    mentorId: activeGuide?.teacherId || null,
    mentorName,
    mentorEmail,
    mentorStatus: mentorStatus || "Pending",
    reviewerName,
    createdAt: team.createdAt instanceof Date ? team.createdAt.toISOString() : team.createdAt,
    projects: team.projects || [],
    members: (team.members || []).map((m: any) => ({
      id: m.id,
      userId: m.userId,
      name: m.user?.name || "Student",
      email: m.user?.email || "",
      rollNumber: m.user?.studentProfile?.rollNumber || "N/A",
      regNo: m.user?.studentProfile?.rollNumber || "N/A",
      semester: m.user?.studentProfile?.semester || team.semester,
      department: m.user?.studentProfile?.department || "CSE",
      role: m.role,
      status: m.status,
      skills: JSON.parse(m.user?.studentProfile?.skills || "[]"),
      github: m.user?.studentProfile?.github || null,
      linkedin: m.user?.studentProfile?.linkedin || null,
      profilePicture: m.user?.studentProfile?.profilePicture || null,
      phone: m.user?.studentProfile?.phoneNumber || m.user?.phoneNumber || null,
      phoneNumber: m.user?.studentProfile?.phoneNumber || m.user?.phoneNumber || null,
    })),
    pendingInvitations: (team.invitations || [])
      .filter((inv: any) => inv.status === "PENDING")
      .map((inv: any) => ({
        id: inv.id,
        receiverId: inv.receiverId,
        receiverName: inv.receiver?.name || inv.receiver?.email || "Invited Student",
        receiverEmail: inv.receiver?.email || "",
        email: inv.receiver?.email || "",
        receiverRoll: inv.receiver?.studentProfile?.rollNumber || "N/A",
        phone: inv.receiver?.studentProfile?.phoneNumber || inv.receiver?.phoneNumber || null,
        phoneNumber: inv.receiver?.studentProfile?.phoneNumber || inv.receiver?.phoneNumber || null,
        skills: JSON.parse(inv.receiver?.studentProfile?.skills || "[]"),
        github: inv.receiver?.studentProfile?.github || null,
        linkedin: inv.receiver?.studentProfile?.linkedin || null,
        status: inv.status,
      })),
  };
}
