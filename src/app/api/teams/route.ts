import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateTtlCache, withTtlCache } from "@/lib/ttlCache";
import {
  TEAM_DETAIL_INCLUDE,
  ensureTeamJoinCode,
  formatTeamPayload,
  generateNextDbTeamId,
  generateUniqueDbTeamJoinCode,
  getTeamLiteratureMetaMap,
} from "@/lib/teamDb";

export async function GET(request: Request) {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const semesterParam = searchParams.get("semester");
    const semester = semesterParam ? parseInt(semesterParam, 10) : undefined;

    const formatted = await withTtlCache(`teams:${session.userId}:${semester || "all"}`, 15000, async () => {
      const teams = await prisma.team.findMany({
        where: {
          OR: [
            { creatorId: session.userId },
            { members: { some: { userId: session.userId } } },
          ],
          ...(semester ? { semester } : {}),
        },
        include: TEAM_DETAIL_INCLUDE,
        orderBy: { createdAt: "desc" },
      });

      const literatureMap = await getTeamLiteratureMetaMap(teams.map((t) => t.id));

      return Promise.all(
        teams.map(async (team) => {
          const joinCode = await ensureTeamJoinCode(team);
          return formatTeamPayload({ ...team, joinCode }, literatureMap.get(team.id) || null);
        })
      );
    });

    return NextResponse.json({ teams: formatted });
  } catch (error: any) {
    console.error("Teams GET error:", error);
    return NextResponse.json({ error: "Failed to fetch teams" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const rawTeamName = body?.teamName ? String(body.teamName).trim() : "";
    const expectedEmail = body?.expectedEmail ? String(body.expectedEmail).trim().toLowerCase() : "";
    const parsedSemester = body?.semester ? parseInt(String(body.semester), 10) : 6;

    if (expectedEmail && session.email.toLowerCase() !== expectedEmail) {
      return NextResponse.json(
        {
          error: `Browser session switched to ${session.name} (${session.email}). Switched view to the active signed-in account — please retry if needed.`,
          sessionMismatch: true,
        },
        { status: 409 }
      );
    }

    if (Number.isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
      return NextResponse.json(
        { error: "Please provide a valid semester." },
        { status: 400 }
      );
    }

    const [{ formattedId }, joinCode] = await Promise.all([
      generateNextDbTeamId(),
      generateUniqueDbTeamJoinCode(),
    ]);
    const resolvedTeamName = rawTeamName || formattedId;

    // Create team with auto-assigned 2026/NNN team ID and unique join code
    const team = await prisma.team.create({
      data: {
        teamName: resolvedTeamName,
        joinCode,
        semester: parsedSemester,
        creatorId: session.userId,
        members: {
          create: {
            userId: session.userId,
            role: "Team Creator",
            status: "ACCEPTED",
          },
        },
      },
      include: TEAM_DETAIL_INCLUDE,
    });

    invalidateTtlCache();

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
