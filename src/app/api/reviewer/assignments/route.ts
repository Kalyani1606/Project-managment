import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTeamLiteratureMetaMap } from "@/lib/teamDb";
import { withTtlCache } from "@/lib/ttlCache";

export async function GET() {
  try {
    const session = getSessionTokenPayload("reviewer");
    if (!session || session.role !== "REVIEWER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const enrichedAssignments = await withTtlCache(
      `reviewer:assignments:${session.userId}`,
      30000,
      async () => {
        const assignments = await prisma.reviewAssignment.findMany({
          where: { reviewerId: session.userId },
          orderBy: { assignedAt: "desc" },
          include: {
            project: {
              include: {
                team: {
                  include: {
                    members: {
                      include: {
                        user: { include: { studentProfile: true } },
                      },
                    },
                  },
                },
                guideRequests: {
                  where: { status: "ACCEPTED" },
                  include: {
                    teacher: { include: { user: true } },
                  },
                },
              },
            },
            evaluation: true,
          },
        });

        const literatureMap = await getTeamLiteratureMetaMap(
          assignments.map((a) => a.project?.teamId).filter(Boolean)
        );

        return assignments.map((a) => {
          const meta = a.project?.teamId ? literatureMap.get(a.project.teamId) : null;
          return {
            ...a,
            project: a.project
              ? {
                  ...a.project,
                  documents: meta?.projectDocuments || [],
                  projectDiary: meta?.projectDiary || [],
                  team: a.project.team
                    ? {
                        ...a.project.team,
                        documents: meta?.projectDocuments || [],
                        projectDiary: meta?.projectDiary || [],
                      }
                    : a.project.team,
                }
              : a.project,
          };
        });
      }
    );

    return NextResponse.json({ assignments: enrichedAssignments });
  } catch (error: any) {
    console.error("Error fetching reviewer assignments:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
