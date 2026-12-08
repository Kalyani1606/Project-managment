import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withTtlCache } from "@/lib/ttlCache";

// GET all evaluations visible to coordinator
export async function GET() {
  try {
    const user = getSessionTokenPayload("coordinator");
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!["COORDINATOR", "INTERNSHIP_COORDINATOR", "HOD"].includes(user.role)) {
      return NextResponse.json({ error: "Forbidden. Coordinator or HOD access required." }, { status: 403 });
    }

    const payload = await withTtlCache("coordinator:evaluations", 30000, async () => {
      const evaluations = await prisma.reviewerEvaluation.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        reviewer: { include: { reviewerProfile: true } },
        auditLogs: { orderBy: { changedAt: "desc" } },
        assignment: {
          include: {
            project: {
              include: {
                team: {
                  include: {
                    members: {
                      where: { status: "ACCEPTED" },
                      include: { user: { include: { studentProfile: true } } },
                    },
                  },
                },
                guideRequests: {
                  where: { status: "ACCEPTED" },
                  include: { teacher: { include: { user: true } } },
                },
              },
            },
          },
        },
      },
    });

      // Summary stats (parallelized)
      const [totalReviewers, totalAssignments, totalSubmitted, totalPending] = await Promise.all([
        prisma.user.count({ where: { role: "REVIEWER" } }),
        prisma.reviewAssignment.count(),
        prisma.reviewAssignment.count({ where: { status: "SUBMITTED" } }),
        prisma.reviewAssignment.count({ where: { status: { in: ["PENDING", "IN_PROGRESS"] } } }),
      ]);

      return {
        evaluations,
        summary: { totalReviewers, totalAssignments, totalSubmitted, totalPending },
      };
    });

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("Error fetching coordinator marks:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
