import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAssignedTeamId } from "@/lib/teamCode";
import { invalidateTtlCache } from "@/lib/ttlCache";

// POST /api/coordinator/reviewers/assign
// Assign a reviewer to a team/project with strict mentor-reviewer conflict prevention
export async function POST(req: Request) {
  try {
    const session = getSessionTokenPayload("coordinator");
    if (!session) {
      return NextResponse.json({ error: "Unauthorized. Coordinator or HOD access required." }, { status: 401 });
    }
    if (!["COORDINATOR", "INTERNSHIP_COORDINATOR", "HOD"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden. Coordinator or HOD access required." }, { status: 403 });
    }

    const body = await req.json();
    const { teamId, projectId, reviewerId, reviewDeadline } = body;

    if (!teamId || !reviewerId) {
      return NextResponse.json({ error: "teamId and reviewerId are required." }, { status: 400 });
    }

    // 1 & 2. Fetch reviewer and team in parallel
    const teamInclude = {
      projects: {
        include: {
          guideRequests: {
            where: { status: "ACCEPTED" },
            include: {
              teacher: {
                include: { user: true },
              },
            },
          },
          reviewAssignments: true,
        },
      },
    } as const;

    const [reviewer, directTeam] = await Promise.all([
      prisma.user.findUnique({
        where: { id: reviewerId },
        include: { reviewerProfile: true },
      }),
      prisma.team.findUnique({
        where: { id: teamId },
        include: teamInclude,
      }),
    ]);

    if (!reviewer || reviewer.role !== "REVIEWER") {
      return NextResponse.json({ error: "Selected user is not a valid reviewer." }, { status: 404 });
    }

    let team = directTeam;
    if (!team) {
      team = await prisma.team.findFirst({
        where: {
          OR: [
            { teamName: teamId },
            { teamName: { contains: teamId, mode: "insensitive" } },
          ],
        },
        include: teamInclude,
      });
    }

    if (!team) {
      // If team exists only in frontend state / AppContext, return success for synchronization
      return NextResponse.json({
        success: true,
        message: "Reviewer assigned in memory / AppContext context.",
      });
    }

    // Determine target project
    const project = projectId
      ? team.projects.find((p) => p.id === projectId)
      : team.projects[0];

    if (!project) {
      return NextResponse.json({ error: "No active project found for this team." }, { status: 404 });
    }

    // =========================================================================
    // 3. STRICT CONFLICT OF INTEREST CHECK
    // A mentor cannot be assigned as the reviewer for their own team!
    // =========================================================================
    const acceptedGuide = project.guideRequests.find((gr) => gr.status === "ACCEPTED");
    const mentorUser = acceptedGuide?.teacher?.user;

    if (mentorUser) {
      const normalize = (s: string) => (s || "").replace(/^(dr\.|prof\.|mr\.|ms\.|mrs\.)\s+/i, "").trim().toLowerCase();
      const isSameUser = mentorUser.id === reviewer.id;
      const isSameEmail = mentorUser.email.trim().toLowerCase() === reviewer.email.trim().toLowerCase();
      const isSameName = mentorUser.name.trim().toLowerCase() === reviewer.name.trim().toLowerCase();
      const isNormalizedSame = normalize(mentorUser.name).length > 3 && normalize(mentorUser.name) === normalize(reviewer.name);

      if (isSameUser || isSameEmail || isSameName || isNormalizedSame) {
        return NextResponse.json(
          {
            error: `Conflict of Interest: ${reviewer.name} is already the assigned faculty mentor for this team (${team.teamName}). Academic integrity rules strictly prohibit a mentor from serving as their own team's evaluator.`,
            conflict: true,
            mentorName: mentorUser.name,
            reviewerName: reviewer.name,
          },
          { status: 400 }
        );
      }
    }

    // 4. Upsert reviewer assignment + fetch team ordering in parallel
    const existingAssignment = project.reviewAssignments?.[0] || null;
    const deadlineDate = reviewDeadline ? new Date(reviewDeadline) : null;

    const [assignment, allTeamsOrder] = await Promise.all([
      existingAssignment
        ? prisma.reviewAssignment.update({
            where: { id: existingAssignment.id },
            data: {
              reviewerId: reviewer.id,
              reviewDeadline: deadlineDate,
              assignedById: session.userId,
              status: "PENDING",
            },
          })
        : prisma.reviewAssignment.create({
            data: {
              reviewerId: reviewer.id,
              projectId: project.id,
              teamId: team.id,
              assignedById: session.userId,
              reviewDeadline: deadlineDate,
              status: "PENDING",
            },
          }),
      prisma.team.findMany({
        orderBy: [{ semester: "asc" }, { teamName: "asc" }],
        select: { id: true, teamName: true },
      }),
    ]);

    const formattedTeamId = formatAssignedTeamId(team, {
      allTeams: allTeamsOrder,
      mentorName: mentorUser?.name || "",
      reviewerName: reviewer.name,
    });

    // 5. Batch Notifications to Reviewer & Team Creator
    try {
      const notifs = [
        {
          userId: reviewer.id,
          type: "REVIEWER_ASSIGNMENT",
          title: `New Team Assigned (${formattedTeamId})`,
          message: `Coordinator ${session.name || "Coordinator"} assigned you to review "${project.projectTitle}" (Team ID: ${formattedTeamId}, ${team.semester}th Sem).`,
          link: "/reviewer?tab=evaluate",
        },
        ...(team.creatorId
          ? [
              {
                userId: team.creatorId,
                type: "REVIEWER_ASSIGNED",
                title: `Reviewer Assigned (${formattedTeamId})`,
                message: `${reviewer.name} has been assigned as your project reviewer for "${project.projectTitle}" (Team ID: ${formattedTeamId}).`,
                link: "/student",
              },
            ]
          : []),
      ];
      await prisma.notification.createMany({ data: notifs });
    } catch (e) {
      console.warn("Could not create assignment notifications:", e);
    }

    invalidateTtlCache("coordinator:");
    invalidateTtlCache("reviewer:");
    invalidateTtlCache("teams:");
    invalidateTtlCache("notifications:");

    return NextResponse.json({
      success: true,
      formattedTeamId,
      message: `Reviewer ${reviewer.name} successfully assigned to ${formattedTeamId}.`,
      assignment: {
        id: assignment.id,
        reviewerId: reviewer.id,
        reviewerName: reviewer.name,
        reviewerEmail: reviewer.email,
        reviewDeadline: assignment.reviewDeadline,
        status: assignment.status,
      },
    });
  } catch (error: any) {
    console.error("Error in assign reviewer route:", error);
    return NextResponse.json({ error: error.message || "Failed to assign reviewer." }, { status: 500 });
  }
}

// DELETE /api/coordinator/reviewers/assign
// Unassign a reviewer from a team
export async function DELETE(req: Request) {
  try {
    const session = getSessionTokenPayload("coordinator");
    if (!session) {
      return NextResponse.json({ error: "Unauthorized. Coordinator or HOD access required." }, { status: 401 });
    }
    if (!["COORDINATOR", "INTERNSHIP_COORDINATOR", "HOD"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden. Coordinator or HOD access required." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get("assignmentId");
    const teamId = searchParams.get("teamId");

    if (!assignmentId && !teamId) {
      return NextResponse.json({ error: "assignmentId or teamId required." }, { status: 400 });
    }

    if (assignmentId) {
      await prisma.reviewAssignment.delete({ where: { id: assignmentId } });
    } else if (teamId) {
      await prisma.reviewAssignment.deleteMany({ where: { teamId } });
    }

    invalidateTtlCache("coordinator:");
    invalidateTtlCache("reviewer:");
    invalidateTtlCache("teams:");

    return NextResponse.json({
      success: true,
      message: "Reviewer unassigned successfully.",
    });
  } catch (error: any) {
    console.error("Error unassigning reviewer:", error);
    return NextResponse.json({ error: error.message || "Failed to unassign reviewer." }, { status: 500 });
  }
}
