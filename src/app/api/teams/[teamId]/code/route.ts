import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findTeamByKey, generateUniqueDbTeamJoinCode } from "@/lib/teamDb";
import { invalidateTtlCache } from "@/lib/ttlCache";

export async function POST(
  _request: Request,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const team = await findTeamByKey(params.teamId);
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const isCreator =
      team.creatorId === session.id ||
      team.creator.email.toLowerCase() === session.email.toLowerCase();

    if (!isCreator) {
      return NextResponse.json(
        { error: "Only the team leader can generate or regenerate the team join code." },
        { status: 403 }
      );
    }

    const joinCode = await generateUniqueDbTeamJoinCode();

    const updated = await prisma.team.update({
      where: { id: team.id },
      data: { joinCode },
    });

    invalidateTtlCache("teams:");

    return NextResponse.json({
      success: true,
      teamId: updated.id,
      joinCode: updated.joinCode,
      message: `Unique team join code ${updated.joinCode} generated! Share it with your teammates.`,
    });
  } catch (error: any) {
    console.error("Generate team join code error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate team join code" },
      { status: 500 }
    );
  }
}
