import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  TEAM_DETAIL_INCLUDE,
  ensureTeamJoinCode,
  formatTeamPayload,
  generateUniqueDbTeamJoinCode,
} from "@/lib/teamDb";

export async function GET(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const semesterParam = searchParams.get("semester");
    const semester = semesterParam ? parseInt(semesterParam, 10) : undefined;

    // Find all teams where user is either creator or a member
    const teams = await prisma.team.findMany({
      where: {
        OR: [
          { creatorId: session.id },
          { members: { some: { userId: session.id } } },
        ],
        ...(semester ? { semester } : {}),
      },
      include: TEAM_DETAIL_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    const formatted = await Promise.all(
      teams.map(async (team) => {
        const joinCode = await ensureTeamJoinCode(team);
        return formatTeamPayload({ ...team, joinCode });
      })
    );

    return NextResponse.json({ teams: formatted });
  } catch (error: any) {
    console.error("Teams GET error:", error);
    return NextResponse.json({ error: "Failed to fetch teams" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { teamName, semester } = body;

    if (!teamName || !semester) {
      return NextResponse.json(
        { error: "Please provide team name and semester." },
        { status: 400 }
      );
    }

    const parsedSemester = parseInt(semester, 10);
    const joinCode = await generateUniqueDbTeamJoinCode();

    // Create team with a unique join code and add creator as Team Creator
    const team = await prisma.team.create({
      data: {
        teamName: teamName.trim(),
        joinCode,
        semester: parsedSemester,
        creatorId: session.id,
        members: {
          create: {
            userId: session.id,
            role: "Team Creator",
            status: "ACCEPTED",
          },
        },
      },
      include: TEAM_DETAIL_INCLUDE,
    });

    return NextResponse.json({
      success: true,
      message: `Team "${team.teamName}" created for Semester ${parsedSemester}.`,
      team: formatTeamPayload(team),
    });
  } catch (error: any) {
    console.error("Team POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to create team" }, { status: 500 });
  }
}
