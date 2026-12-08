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

export interface TeamLiteratureMeta {
  teamId: string;
  domainReason: string;
  shortDescription: string;
  researchPapers: any[];
  basePaper: any | null;
  projectDocuments: any[];
  projectDiary: any[];
}

let ensureLiteratureTablePromise: Promise<void> | null = null;

export async function ensureTeamLiteratureTable() {
  if (!ensureLiteratureTablePromise) {
    ensureLiteratureTablePromise = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "TeamLiteratureMeta" (
          "teamId" TEXT PRIMARY KEY,
          "domainReason" TEXT NOT NULL DEFAULT '',
          "shortDescription" TEXT NOT NULL DEFAULT '',
          "researchPapers" TEXT NOT NULL DEFAULT '[]',
          "basePaper" TEXT,
          "projectDocuments" TEXT NOT NULL DEFAULT '[]',
          "projectDiary" TEXT NOT NULL DEFAULT '[]',
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `)
      .then(() =>
        prisma.$executeRawUnsafe(`
          ALTER TABLE "TeamLiteratureMeta"
          ADD COLUMN IF NOT EXISTS "projectDocuments" TEXT NOT NULL DEFAULT '[]',
          ADD COLUMN IF NOT EXISTS "projectDiary" TEXT NOT NULL DEFAULT '[]'
        `)
      )
      .then(() => undefined)
      .catch((err) => {
        ensureLiteratureTablePromise = null;
        throw err;
      });
  }
  return ensureLiteratureTablePromise;
}

export async function getTeamLiteratureMetaMap(
  teamIds: string[],
  options: { includeDataUrls?: boolean } = {}
): Promise<Map<string, TeamLiteratureMeta>> {
  const includeDataUrls = Boolean(options.includeDataUrls);
  const uniqueIds = Array.from(new Set(teamIds.filter(Boolean)));
  const map = new Map<string, TeamLiteratureMeta>();
  if (uniqueIds.length === 0) return map;

  try {
    await ensureTeamLiteratureTable();
    const rows = await prisma.$queryRawUnsafe<
      Array<{
        teamId: string;
        domainReason: string | null;
        shortDescription: string | null;
        researchPapers: string | null;
        basePaper: string | null;
        projectDocuments: string | null;
        projectDiary: string | null;
      }>
    >(
      `SELECT "teamId", "domainReason", "shortDescription", "researchPapers", "basePaper", "projectDocuments", "projectDiary" FROM "TeamLiteratureMeta" WHERE "teamId" = ANY($1::text[])`,
      uniqueIds
    );

    for (const row of rows) {
      let parsedPapers: any[] = [];
      let parsedBase: any | null = null;
      let parsedDocs: any[] = [];
      let parsedDiary: any[] = [];
      try {
        parsedPapers = JSON.parse(row.researchPapers || "[]");
        if (!Array.isArray(parsedPapers)) parsedPapers = [];
      } catch {
        parsedPapers = [];
      }
      try {
        parsedBase = row.basePaper ? JSON.parse(row.basePaper) : null;
      } catch {
        parsedBase = null;
      }
      try {
        parsedDocs = JSON.parse(row.projectDocuments || "[]");
        if (!Array.isArray(parsedDocs)) parsedDocs = [];
      } catch {
        parsedDocs = [];
      }
      if (!includeDataUrls && parsedDocs.length > 0) {
        parsedDocs = parsedDocs.map((d: any) =>
          d && typeof d === "object"
            ? {
                ...d,
                hasDataUrl: Boolean(d.dataUrl || d.hasDataUrl),
                dataUrl: undefined,
              }
            : d
        );
      }
      try {
        parsedDiary = JSON.parse(row.projectDiary || "[]");
        if (!Array.isArray(parsedDiary)) parsedDiary = [];
      } catch {
        parsedDiary = [];
      }
      map.set(row.teamId, {
        teamId: row.teamId,
        domainReason: row.domainReason || "",
        shortDescription: row.shortDescription || "",
        researchPapers: parsedPapers,
        basePaper: parsedBase,
        projectDocuments: parsedDocs,
        projectDiary: parsedDiary,
      });
    }
  } catch (err) {
    console.warn("Unable to read TeamLiteratureMeta:", err);
  }

  return map;
}

export async function upsertTeamLiteratureMeta(
  teamId: string,
  updates: Partial<Omit<TeamLiteratureMeta, "teamId">> & {
    upsertProjectDocument?: any;
    removeProjectDocumentId?: string;
  }
): Promise<TeamLiteratureMeta> {
  await ensureTeamLiteratureTable();
  const existingMap = await getTeamLiteratureMetaMap([teamId], { includeDataUrls: true });
  const current = existingMap.get(teamId) || {
    teamId,
    domainReason: "",
    shortDescription: "",
    researchPapers: [],
    basePaper: null,
    projectDocuments: [],
    projectDiary: [],
  };

  // Preserve stored base64 dataUrl on unchanged documents when callers send stripped metadata
  const existingDocsById = new Map<string, any>();
  for (const existingDoc of current.projectDocuments || []) {
    if (existingDoc?.id) existingDocsById.set(String(existingDoc.id), existingDoc);
  }
  let mergedDocs: any[];
  if (updates.upsertProjectDocument && typeof updates.upsertProjectDocument === "object") {
    const incoming = updates.upsertProjectDocument;
    const prevDoc = incoming.id ? existingDocsById.get(String(incoming.id)) : null;
    const preservedDataUrl = incoming.dataUrl || (incoming.hasDataUrl ? prevDoc?.dataUrl : undefined);
    const nextDoc = {
      ...incoming,
      ...(preservedDataUrl ? { dataUrl: preservedDataUrl, hasDataUrl: true } : {}),
    };
    const filtered = (current.projectDocuments || []).filter((d: any) => {
      if (!d) return false;
      if (nextDoc.id && d.id === nextDoc.id) return false;
      if (
        nextDoc.phaseKey &&
        nextDoc.reviewKey &&
        nextDoc.fieldKey &&
        d.phaseKey === nextDoc.phaseKey &&
        d.reviewKey === nextDoc.reviewKey &&
        d.fieldKey === nextDoc.fieldKey
      ) {
        return false;
      }
      return true;
    });
    mergedDocs = [...filtered, nextDoc];
  } else if (updates.removeProjectDocumentId) {
    const targetId = String(updates.removeProjectDocumentId);
    mergedDocs = (current.projectDocuments || []).filter((d: any) => d && String(d.id) !== targetId);
  } else {
    mergedDocs = Array.isArray(updates.projectDocuments)
      ? updates.projectDocuments.map((doc: any) => {
          if (!doc || typeof doc !== "object") return doc;
          const prevDoc = doc.id ? existingDocsById.get(String(doc.id)) : null;
          const preservedDataUrl = doc.dataUrl || (doc.hasDataUrl ? prevDoc?.dataUrl : undefined);
          return {
            ...doc,
            ...(preservedDataUrl ? { dataUrl: preservedDataUrl, hasDataUrl: true } : {}),
          };
        })
      : current.projectDocuments;
  }

  const next: TeamLiteratureMeta = {
    teamId,
    domainReason: updates.domainReason !== undefined ? updates.domainReason : current.domainReason,
    shortDescription:
      updates.shortDescription !== undefined ? updates.shortDescription : current.shortDescription,
    researchPapers: Array.isArray(updates.researchPapers)
      ? updates.researchPapers
      : current.researchPapers,
    basePaper: updates.basePaper !== undefined ? updates.basePaper : current.basePaper,
    projectDocuments: mergedDocs,
    projectDiary: Array.isArray(updates.projectDiary)
      ? updates.projectDiary
      : current.projectDiary,
  };

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO "TeamLiteratureMeta" ("teamId", "domainReason", "shortDescription", "researchPapers", "basePaper", "projectDocuments", "projectDiary", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      ON CONFLICT ("teamId") DO UPDATE SET
        "domainReason" = EXCLUDED."domainReason",
        "shortDescription" = EXCLUDED."shortDescription",
        "researchPapers" = EXCLUDED."researchPapers",
        "basePaper" = EXCLUDED."basePaper",
        "projectDocuments" = EXCLUDED."projectDocuments",
        "projectDiary" = EXCLUDED."projectDiary",
        "updatedAt" = NOW()
    `,
    teamId,
    next.domainReason,
    next.shortDescription,
    JSON.stringify(next.researchPapers),
    next.basePaper ? JSON.stringify(next.basePaper) : null,
    JSON.stringify(next.projectDocuments),
    JSON.stringify(next.projectDiary)
  );

  return {
    ...next,
    projectDocuments: (next.projectDocuments || []).map((d: any) =>
      d && typeof d === "object"
        ? { ...d, hasDataUrl: Boolean(d.dataUrl || d.hasDataUrl), dataUrl: undefined }
        : d
    ),
  };
}

export function formatTeamPayload(team: any, literatureMeta?: TeamLiteratureMeta | null) {
  const latestProject = Array.isArray(team.projects) ? team.projects[0] : null;
  const rawDomain = latestProject?.domain || "";
  const resolvedDomain = rawDomain === "Pending Selection" ? "" : rawDomain;
  const rawTitle = latestProject?.projectTitle || "";
  const isPlaceholderTitle =
    rawTitle === `${team.teamName} Project` &&
    (!resolvedDomain || latestProject?.description === "Project created upon faculty mentor request");
  const resolvedTitle = isPlaceholderTitle ? "" : rawTitle;
  const rawProblem = latestProject?.problemStatement || "";
  const resolvedProblem =
    rawProblem === "Mentor supervision requested prior to topic lock." ? "" : rawProblem;
  const rawDesc = latestProject?.description || "";
  const resolvedDesc =
    rawDesc === "Project created upon faculty mentor request" ? "" : rawDesc;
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
    domain: resolvedDomain,
    domainReason: literatureMeta?.domainReason || "",
    projectTitle: resolvedTitle,
    problemStatement: resolvedProblem,
    shortDescription: literatureMeta?.shortDescription || resolvedDesc,
    researchPapers: literatureMeta?.researchPapers || [],
    basePaper: literatureMeta?.basePaper || null,
    documents: literatureMeta?.projectDocuments || [],
    projectDiary: literatureMeta?.projectDiary || [],
    hasLiteratureMeta: Boolean(literatureMeta),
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
