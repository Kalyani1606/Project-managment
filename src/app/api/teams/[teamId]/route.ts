import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findTeamByKey } from "@/lib/teamDb";
import { invalidateTtlCache } from "@/lib/ttlCache";

export async function DELETE(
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
        { error: "Only the team leader can delete this team." },
        { status: 403 }
      );
    }

    // Notify any joined teammates before deleting the team
    const memberIdsToNotify = team.members
      .map((m) => m.userId)
      .filter((uid) => uid && uid !== session.id);

    if (memberIdsToNotify.length > 0) {
      await prisma.notification.createMany({
        data: memberIdsToNotify.map((userId) => ({
          userId,
          type: "TEAM_DELETED",
          title: `Team "${team.teamName}" Deleted`,
          message: `${session.name} deleted project team "${team.teamName}". You can now create or join another team.`,
          link: "/student",
        })),
      });
    }

    await prisma.team.delete({
      where: { id: team.id },
    });

    invalidateTtlCache("teams:");
    invalidateTtlCache("coordinator:");
    invalidateTtlCache("mentor:");

    return NextResponse.json({
      success: true,
      deletedTeamId: team.id,
      teamName: team.teamName,
      message: `Team "${team.teamName}" has been deleted.`,
    });
  } catch (error: any) {
    console.error("Team DELETE error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete team" },
      { status: 500 }
    );
  }
}
