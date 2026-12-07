import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeTeamJoinCode } from "@/lib/teamCode";
import { TEAM_DETAIL_INCLUDE, formatTeamPayload, getTeamLiteratureMetaMap } from "@/lib/teamDb";
import { invalidateTtlCache } from "@/lib/ttlCache";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const joinCode = normalizeTeamJoinCode(body?.joinCode);
    const expectedEmail = body?.expectedEmail ? String(body.expectedEmail).trim().toLowerCase() : "";

    if (expectedEmail && session.email.toLowerCase() !== expectedEmail) {
      return NextResponse.json(
        {
          error: `This tab's session switched to ${session.name} (${session.email}). Synced view to the active account — please try again.`,
          sessionMismatch: true,
        },
        { status: 409 }
      );
    }

    if (!joinCode || joinCode.length < 4) {
      return NextResponse.json(
        { error: "Please enter a valid team join code (e.g. PH-7K9M2Q)." },
        { status: 400 }
      );
    }

    const team = await prisma.team.findFirst({
      where: {
        joinCode: {
          equals: joinCode,
          mode: "insensitive",
        },
      },
      include: TEAM_DETAIL_INCLUDE,
    });

    if (!team) {
      return NextResponse.json(
        { error: "Invalid team join code. Please check the code shared by your team leader." },
        { status: 404 }
      );
    }

    const isAlreadyMember = team.members.some(
      (m) => m.userId === session.id && m.status === "ACCEPTED"
    );
    if (isAlreadyMember || team.creatorId === session.id) {
      return NextResponse.json(
        { error: `You are already a member of team "${team.teamName}".` },
        { status: 400 }
      );
    }

    await prisma.teamMember.upsert({
      where: {
        teamId_userId: {
          teamId: team.id,
          userId: session.id,
        },
      },
      update: {
        status: "ACCEPTED",
        role: "Team Member",
      },
      create: {
        teamId: team.id,
        userId: session.id,
        role: "Team Member",
        status: "ACCEPTED",
      },
    });

    // Mark any pending email invitations to this student for this team as ACCEPTED
    await prisma.teamInvitation.updateMany({
      where: {
        teamId: team.id,
        receiverId: session.id,
        status: "PENDING",
      },
      data: { status: "ACCEPTED" },
    });

    await prisma.notification.create({
      data: {
        userId: team.creatorId,
        type: "INVITE_ACCEPTED",
        title: "Teammate Joined via Code!",
        message: `${session.name} joined your team "${team.teamName}" using join code ${team.joinCode}.`,
        link: "/student",
      },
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
    invalidateTtlCache("notifications:");

    return NextResponse.json({
      success: true,
      message: `Successfully joined team "${team.teamName}"!`,
      team: formatTeamPayload(refreshedTeam || team, metaMap.get(team.id) || null),
    });
  } catch (error: any) {
    console.error("Join team by code error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to join team" },
      { status: 500 }
    );
  }
}
