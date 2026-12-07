import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendAcademicEmail } from "@/lib/email";
import { MAX_MENTOR_TEAMS } from "@/lib/teamCode";
import { TEAM_DETAIL_INCLUDE, findTeamByKey, formatTeamPayload, getTeamLiteratureMetaMap } from "@/lib/teamDb";
import { invalidateTtlCache } from "@/lib/ttlCache";

export async function POST(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3001";

    const body = await request.json().catch(() => ({}));
    const mentorInput = body?.mentorInput ? String(body.mentorInput).trim() : "";
    const mentorId = body?.mentorId ? String(body.mentorId).trim() : "";
    const expectedEmail = body?.expectedEmail ? String(body.expectedEmail).trim().toLowerCase() : "";

    if (expectedEmail && session.email.toLowerCase() !== expectedEmail) {
      return NextResponse.json(
        {
          error: `Browser session switched to ${session.name} (${session.email}). Synced view — please retry.`,
          sessionMismatch: true,
        },
        { status: 409 }
      );
    }

    if (!mentorInput && !mentorId) {
      return NextResponse.json(
        { error: "Please enter the mentor's name or email address." },
        { status: 400 }
      );
    }

    const team = await findTeamByKey(params.teamId);
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const isTeamMember =
      team.creatorId === session.id ||
      team.members.some((m) => m.userId === session.id && m.status === "ACCEPTED");

    if (!isTeamMember) {
      return NextResponse.json(
        { error: "Only team members can send a mentor supervision request for this team." },
        { status: 403 }
      );
    }

    // Resolve registered Faculty Mentor (Teacher / HOD)
    const candidates = await prisma.user.findMany({
      where: {
        role: { in: ["TEACHER", "HOD"] },
        teacherProfile: { isNot: null },
      },
      include: { teacherProfile: true },
    });

    const cleanInputLower = mentorInput.toLowerCase();
    const mentorUser = candidates.find((u) => {
      if (mentorId && (u.teacherProfile?.id === mentorId || u.id === mentorId)) return true;
      if (!cleanInputLower) return false;
      if (u.email.toLowerCase() === cleanInputLower) return true;
      if (u.name.trim().toLowerCase() === cleanInputLower) return true;
      return false;
    }) || candidates.find((u) => cleanInputLower && u.name.trim().toLowerCase().includes(cleanInputLower));

    if (!mentorUser || !mentorUser.teacherProfile) {
      return NextResponse.json(
        {
          error: `No registered faculty mentor found for "${mentorInput || mentorId}". Please pick a faculty mentor from the list or enter their registered email.`,
        },
        { status: 404 }
      );
    }

    const teacherProfile = mentorUser.teacherProfile;

    // Ensure project row exists on this team so GuideRequest can be linked immediately
    let project: { id: string; projectTitle: string } | null = team.projects?.[0] || null;
    if (!project) {
      project = await prisma.project.create({
        data: {
          teamId: team.id,
          semester: team.semester || 6,
          projectTitle: `${team.teamName} Project`,
          problemStatement: "Pending domain and topic finalization",
          description: "Project created upon faculty mentor request",
          domain: "Pending Selection",
          technologies: "[]",
          status: "PROJECT_CREATED",
        },
      });
    }

    // Strict 5-team capacity limit per mentor
    const acceptedForMentor = await prisma.guideRequest.findMany({
      where: {
        teacherId: teacherProfile.id,
        status: "ACCEPTED",
        projectId: { not: project.id },
      },
      distinct: ["projectId"],
      select: { projectId: true },
    });

    if (acceptedForMentor.length >= MAX_MENTOR_TEAMS) {
      return NextResponse.json(
        {
          error: `Capacity Limit Reached: ${mentorUser.name} already guides ${acceptedForMentor.length}/${MAX_MENTOR_TEAMS} teams. Each mentor can only have ${MAX_MENTOR_TEAMS} teams.`,
          limitReached: true,
        },
        { status: 400 }
      );
    }

    // Supersede older pending requests for this team's project and create/update pending request
    await prisma.guideRequest.updateMany({
      where: {
        projectId: project.id,
        status: "PENDING",
      },
      data: { status: "REJECTED" },
    });

    const guideRequest = await prisma.guideRequest.create({
      data: {
        projectId: project.id,
        teacherId: teacherProfile.id,
        requestedById: session.id,
        roleType: "Lead Guide",
        status: "PENDING",
      },
    });

    // Notify faculty mentor inside Portal + Notification drawer
    await prisma.notification.create({
      data: {
        userId: mentorUser.id,
        type: "GUIDE_REQUEST",
        title: `Mentor Request from Team ${team.teamName}`,
        message: `${session.name} invited you to mentor team "${team.teamName}" (Semester ${team.semester}). Open Mentor Portal to Accept or Reject.`,
        link: `/mentor?tab=requests&requestId=${guideRequest.id}`,
        metadata: JSON.stringify({
          requestId: guideRequest.id,
          teamId: team.id,
          teamName: team.teamName,
          semester: team.semester,
          studentName: session.name,
        }),
      },
    });

    // Dispatch email with clickable Accept / Reject links redirecting straight to Mentor Portal
    const emailResult = await sendAcademicEmail({
      recipientId: mentorUser.id,
      toEmail: mentorUser.email,
      studentName: mentorUser.name,
      inviterName: session.name,
      teamName: team.teamName,
      semester: team.semester,
      projectTitle: project.projectTitle,
      baseUrl: origin,
      actionUrl: `/mentor?tab=requests&requestId=${guideRequest.id}&decision=accept`,
      rejectUrl: `/mentor?tab=requests&requestId=${guideRequest.id}&decision=reject`,
      subject: `Mentor Supervision Request: Team "${team.teamName}" from ${session.name}`,
      emailType: "GUIDE_REQUEST_SUBMITTED",
    });

    const [refreshedTeam, metaMap] = await Promise.all([
      prisma.team.findUnique({
        where: { id: team.id },
        include: TEAM_DETAIL_INCLUDE,
      }),
      getTeamLiteratureMetaMap([team.id]),
    ]);

    invalidateTtlCache("teams:");
    invalidateTtlCache("coordinator:");
    invalidateTtlCache("mentor:");
    invalidateTtlCache("notifications:");
    invalidateTtlCache("staff:");

    return NextResponse.json({
      success: true,
      deliveredVia: emailResult.deliveredVia,
      requestId: guideRequest.id,
      mentor: {
        id: teacherProfile.id,
        userId: mentorUser.id,
        name: mentorUser.name,
        email: mentorUser.email,
        activeTeamsCount: acceptedForMentor.length,
        maxTeams: MAX_MENTOR_TEAMS,
      },
      team: formatTeamPayload(refreshedTeam || team, metaMap.get(team.id) || null),
      message: `Supervision request & email sent to ${mentorUser.name} (${mentorUser.email})! They currently guide ${acceptedForMentor.length}/${MAX_MENTOR_TEAMS} teams.`,
    });
  } catch (error: any) {
    console.error("Team mentor request error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send mentor request" },
      { status: 500 }
    );
  }
}
