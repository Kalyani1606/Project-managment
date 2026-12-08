import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateTtlCache } from "@/lib/ttlCache";
import {
  TEAM_DETAIL_INCLUDE,
  findTeamByKey,
  formatTeamPayload,
  getTeamLiteratureMetaMap,
  upsertTeamLiteratureMeta,
} from "@/lib/teamDb";

export async function GET(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const docId = searchParams.get("docId")?.trim();
    const team = await findTeamByKey(params.teamId);
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const isTeamMember =
      team.creatorId === session.userId ||
      team.members.some((m) => m.userId === session.userId);
    const isStaffViewer = ["TEACHER", "HOD", "MENTOR", "REVIEWER", "COORDINATOR"].includes(session.role);

    if (!isTeamMember && !isStaffViewer) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const metaMap = await getTeamLiteratureMetaMap([team.id], { includeDataUrls: Boolean(docId) });
    const meta = metaMap.get(team.id) || null;

    if (docId) {
      const foundDoc = (meta?.projectDocuments || []).find((d: any) => d?.id === docId) || null;
      if (!foundDoc) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }
      return NextResponse.json({ document: foundDoc });
    }

    return NextResponse.json({ team: formatTeamPayload(team, meta) });
  } catch (error: any) {
    console.error("Team project GET error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch project details" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const expectedEmail = body?.expectedEmail ? String(body.expectedEmail).trim().toLowerCase() : "";
    if (expectedEmail && session.email.toLowerCase() !== expectedEmail) {
      return NextResponse.json(
        {
          error: `Browser session switched to ${session.name} (${session.email}). View synced to active account.`,
          sessionMismatch: true,
        },
        { status: 409 }
      );
    }

    const team = await findTeamByKey(params.teamId);
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const isTeamMember =
      team.creatorId === session.userId ||
      team.members.some((m) => m.userId === session.userId);
    const isTeamMentor =
      Array.isArray(team.projects) &&
      team.projects.some((p: any) =>
        (p.guideRequests || []).some((gr: any) => gr.teacher?.userId === session.userId)
      );

    if (!isTeamMember && !isTeamMentor) {
      return NextResponse.json(
        { error: "Only members or the assigned mentor of this team can update project details." },
        { status: 403 }
      );
    }

    const hasDomain = body?.domain !== undefined;
    const hasTitle = body?.projectTitle !== undefined;
    const hasProblem = body?.problemStatement !== undefined;
    const hasShortDesc = body?.shortDescription !== undefined;
    const hasReason = body?.domainReason !== undefined;
    const hasPapers = Array.isArray(body?.researchPapers);
    const hasBasePaper = body?.basePaper !== undefined;
    const incomingDocs = Array.isArray(body?.projectDocuments)
      ? body.projectDocuments
      : Array.isArray(body?.documents)
      ? body.documents
      : null;
    const upsertDoc =
      body?.upsertProjectDocument && typeof body.upsertProjectDocument === "object"
        ? body.upsertProjectDocument
        : null;
    const removeDocId = body?.removeProjectDocumentId
      ? String(body.removeProjectDocumentId).trim()
      : "";
    const hasDocs = incomingDocs !== null || upsertDoc !== null || Boolean(removeDocId);
    const hasDiary = Array.isArray(body?.projectDiary);

    const latestProject = Array.isArray(team.projects) ? team.projects[0] : null;
    const nextDomain = hasDomain ? String(body.domain || "").trim() : undefined;
    const nextTitle = hasTitle ? String(body.projectTitle || "").trim() : undefined;
    const nextProblem = hasProblem ? String(body.problemStatement || "").trim() : undefined;
    const nextShortDesc = hasShortDesc ? String(body.shortDescription || "").trim() : undefined;

    if (latestProject) {
      const updateData: Record<string, any> = {};
      if (nextDomain !== undefined && nextDomain) updateData.domain = nextDomain;
      if (nextTitle !== undefined && nextTitle) updateData.projectTitle = nextTitle;
      if (nextProblem !== undefined) {
        updateData.problemStatement = nextProblem || latestProject.problemStatement;
      }
      if (nextShortDesc !== undefined) {
        updateData.description = nextShortDesc || latestProject.description;
      }
      if (Object.keys(updateData).length > 0) {
        await prisma.project.update({
          where: { id: latestProject.id },
          data: updateData,
        });
      }
    } else {
      await prisma.project.create({
        data: {
          teamId: team.id,
          semester: team.semester || 6,
          projectTitle: nextTitle || `${team.teamName} Project`,
          problemStatement: nextProblem || "Project topic submitted by team.",
          description: nextShortDesc || "Project created from Student Portal.",
          domain: nextDomain || "Pending Selection",
          technologies: "[]",
          status: "PROJECT_CREATED",
        },
      });
    }

    let savedMeta = null;
    if (hasReason || hasShortDesc || hasPapers || hasBasePaper || hasDocs || hasDiary) {
      savedMeta = await upsertTeamLiteratureMeta(team.id, {
        ...(hasReason ? { domainReason: String(body.domainReason || "") } : {}),
        ...(hasShortDesc ? { shortDescription: String(body.shortDescription || "") } : {}),
        ...(hasPapers ? { researchPapers: body.researchPapers } : {}),
        ...(hasBasePaper ? { basePaper: body.basePaper } : {}),
        ...(incomingDocs !== null ? { projectDocuments: incomingDocs } : {}),
        ...(upsertDoc !== null ? { upsertProjectDocument: upsertDoc } : {}),
        ...(removeDocId ? { removeProjectDocumentId: removeDocId } : {}),
        ...(hasDiary ? { projectDiary: body.projectDiary } : {}),
      });
    }

    const projectChanged = Boolean(
      (latestProject && (nextDomain || nextTitle || nextProblem !== undefined || nextShortDesc !== undefined)) ||
      !latestProject
    );
    const [refreshedTeam, metaMap] = await Promise.all([
      projectChanged
        ? prisma.team.findUnique({
            where: { id: team.id },
            include: TEAM_DETAIL_INCLUDE,
          })
        : Promise.resolve(team),
      savedMeta ? Promise.resolve(new Map([[team.id, savedMeta]])) : getTeamLiteratureMetaMap([team.id]),
    ]);

    invalidateTtlCache("teams:");
    invalidateTtlCache("mentor:");
    invalidateTtlCache("coordinator:");
    invalidateTtlCache("reviewer:");

    return NextResponse.json({
      success: true,
      team: formatTeamPayload(refreshedTeam || team, metaMap.get(team.id) || null),
      message: "Project details and research papers saved successfully.",
    });
  } catch (error: any) {
    console.error("Team project PUT error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update team project details" },
      { status: 500 }
    );
  }
}
