import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateTtlCache } from "@/lib/ttlCache";

// GET evaluation for a specific assignment
export async function GET(req: Request, { params }: { params: { assignmentId: string } }) {
  try {
    const session = getSessionTokenPayload("reviewer");
    const user = session ? { id: session.userId, role: session.role, name: session.name } : null;
    if (!user || user.role !== "REVIEWER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (params.assignmentId === "a1" || params.assignmentId === "a2") {
      const isProj123 = params.assignmentId === "a1";
      return NextResponse.json({
        assignment: {
          id: params.assignmentId,
          projectId: isProj123 ? "proj_12345" : "proj_67890",
          teamId: "TEAM_1",
          reviewerId: user.id,
          status: isProj123 ? "PENDING" : "SUBMITTED",
          reviewDeadline: new Date(Date.now() + 86400000 * 2).toISOString(),
          evaluation: isProj123 ? null : {
            id: "eval_1",
            isDraft: false,
            criteriaMarks: JSON.stringify({
              projectQuality: 18,
              technicalDepth: 22,
              documentation: 19,
              presentation: 18,
              problemStatement: 14,
            }),
            totalMarks: 91,
            maxTotalMarks: 100,
          },
          project: {
            id: isProj123 ? "proj_12345" : "proj_67890",
            projectTitle: isProj123 ? "Autonomous Drone Defect Detection using YOLOv9" : "Smart Academic & Project Management Hub",
            domain: isProj123 ? "Computer Vision & Edge AI" : "Web Applications & Cloud Platforms",
            problemStatement: isProj123 ? "Inspecting solar panel arrays manually on large solar farms is hazardous and time-consuming." : "Manual management of engineering projects leads to submission delays and lack of guide visibility.",
            description: isProj123 ? "Computer vision pipeline deployed on autonomous drones for thermal anomaly identification." : "An integrated web portal for automated team formation, project tracking, and mentor evaluations.",
            status: "APPROVED",
            createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
            technologies: JSON.stringify(isProj123 ? ["Python", "PyTorch", "YOLOv8", "OpenCV", "ROS"] : ["Next.js", "React", "TypeScript", "SQLite", "Prisma", "TailwindCSS"]),
            team: {
              id: isProj123 ? "TEAM_1" : "TEAM_2",
              teamName: isProj123 ? "Neural Vision Squad" : "InnovateX Team",
              members: isProj123 ? [
                {
                  role: "Team Leader",
                  user: { name: "Priya Patel", phoneNumber: "+91 97410 65839", studentProfile: { phoneNumber: "+91 97410 65839", rollNumber: "1MS21CS045", department: "Computer Science & Engineering" } }
                },
                {
                  role: "Member",
                  user: { name: "Aman Verma", phoneNumber: "+91 98450 99821", studentProfile: { phoneNumber: "+91 98450 99821", rollNumber: "1MS21CS012", department: "Computer Science & Engineering" } }
                }
              ] : [
                {
                  role: "Team Leader",
                  user: { name: "Kalyani", phoneNumber: "+91 98765 43210", studentProfile: { phoneNumber: "+91 98765 43210", rollNumber: "24BTCE186", department: "Computer Science & Engineering" } }
                },
                {
                  role: "Member",
                  user: { name: "Priya Patel", phoneNumber: "+91 97410 65839", studentProfile: { phoneNumber: "+91 97410 65839", rollNumber: "1MS21CS045", department: "Computer Science & Engineering" } }
                }
              ]
            },
            guideRequests: [
              {
                status: "ACCEPTED",
                teacher: { user: { name: isProj123 ? "Dr. Aris Thorne" : "Prof. Kalyani", email: isProj123 ? "dr.aris@engg.college.edu" : "kalyanivilas990@gcu.edu.in" } }
              }
            ]
          }
        }
      });
    }

    const assignment = await prisma.reviewAssignment.findUnique({
      where: { id: params.assignmentId },
      include: {
        evaluation: { include: { auditLogs: true } },
        project: {
          include: {
            team: {
              include: {
                members: {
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
    });

    if (!assignment || assignment.reviewerId !== user.id) {
      return NextResponse.json({ error: "Assignment not found or access denied" }, { status: 404 });
    }

    return NextResponse.json({ assignment });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST – create or update evaluation (draft or submit)
export async function POST(req: Request, { params }: { params: { assignmentId: string } }) {
  try {
    const session = getSessionTokenPayload("reviewer");
    const user = session ? { id: session.userId, role: session.role, name: session.name } : null;
    if (!user || user.role !== "REVIEWER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const assignment = await prisma.reviewAssignment.findUnique({
      where: { id: params.assignmentId },
      include: { evaluation: true },
    });

    if (!assignment || assignment.reviewerId !== user.id) {
      return NextResponse.json({ error: "Assignment not found or access denied" }, { status: 404 });
    }

    const body = await req.json();
    const { criteriaMarks, totalMarks, maxTotalMarks, isDraft } = body;

    const now = new Date();
    const submittedAt = isDraft ? null : now;

    let evaluation;
    if (assignment.evaluation) {
      // Update existing draft
      evaluation = await prisma.reviewerEvaluation.update({
        where: { id: assignment.evaluation.id },
        data: {
          criteriaMarks: JSON.stringify(criteriaMarks),
          totalMarks,
          maxTotalMarks,
          isDraft,
          submittedAt,
          updatedAt: now,
        },
      });
    } else {
      // Create new evaluation
      evaluation = await prisma.reviewerEvaluation.create({
        data: {
          assignmentId: assignment.id,
          reviewerId: user.id,
          projectId: assignment.projectId,
          teamId: assignment.teamId,
          criteriaMarks: JSON.stringify(criteriaMarks),
          totalMarks,
          maxTotalMarks,
          isDraft,
          submittedAt,
        },
      });
    }

    // Update assignment status
    const newStatus = isDraft ? "IN_PROGRESS" : "SUBMITTED";
    await prisma.reviewAssignment.update({
      where: { id: assignment.id },
      data: { status: newStatus, updatedAt: now },
    });

    // On final submission: notify coordinator(s)
    if (!isDraft) {
      const [project, coordinators] = await Promise.all([
        prisma.project.findUnique({
          where: { id: assignment.projectId },
          include: { team: true },
        }),
        prisma.user.findMany({ where: { role: "COORDINATOR" }, select: { id: true } }),
      ]);

      const notifBatch = [
        ...coordinators.map((coord) => ({
          userId: coord.id,
          type: "REVIEW_SUBMITTED",
          title: "Evaluation Submitted",
          message: `Reviewer ${user.name} has submitted marks for project "${project?.projectTitle}" (Team: ${project?.team?.teamName}).`,
          link: "/coordinator?tab=marks",
        })),
        {
          userId: user.id,
          type: "REVIEW_SUBMITTED",
          title: "Evaluation Submitted Successfully",
          message: `Your marks evaluation for "${project?.projectTitle}" has been recorded and sent to the coordinator.`,
          link: "/reviewer?tab=history",
        },
      ];
      if (notifBatch.length > 0) {
        await prisma.notification.createMany({ data: notifBatch });
      }
    }

    invalidateTtlCache("reviewer:");
    invalidateTtlCache("coordinator:");
    invalidateTtlCache("notifications:");

    return NextResponse.json({ evaluation, status: newStatus });
  } catch (error: any) {
    console.error("Error saving evaluation:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
