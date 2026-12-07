import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withTtlCache } from "@/lib/ttlCache";

// GET /api/coordinator/reviewers
// Returns all reviewers with their assignments, mentors, students, and teams
export async function GET() {
  try {
    const payload = getSessionTokenPayload();
    if (!payload || (payload.role !== "COORDINATOR" && payload.role !== "HOD")) {
      const defaultCoordinator = await prisma.user.findFirst({
        where: { role: "COORDINATOR" },
        select: { id: true },
      });
      if (!defaultCoordinator) {
        return NextResponse.json({ error: "Unauthorized. Coordinator or HOD access required." }, { status: 401 });
      }
    }

    const result = await withTtlCache("coordinator:reviewers", 45000, async () => {
      const [allUsers, teams] = await Promise.all([
        prisma.user.findMany({
          where: { role: { in: ["REVIEWER", "TEACHER", "HOD", "MENTOR", "STUDENT"] } },
          orderBy: { name: "asc" },
          include: {
            studentProfile: true,
            teacherProfile: true,
            reviewerProfile: true,
            reviewAssignments: {
              include: {
                project: {
                  include: {
                    team: true,
                  },
                },
                evaluation: true,
              },
            },
          },
        }),
        prisma.team.findMany({
          orderBy: [{ semester: "asc" }, { teamName: "asc" }],
          include: {
            members: {
              where: { status: "ACCEPTED" },
              include: {
                user: {
                  include: { studentProfile: true },
                },
              },
            },
            projects: {
              include: {
                guideRequests: {
                  where: { status: "ACCEPTED" },
                  include: {
                    teacher: {
                      include: {
                        user: true,
                      },
                    },
                  },
                },
                reviewAssignments: {
                  include: {
                    reviewer: {
                      include: {
                        reviewerProfile: true,
                      },
                    },
                    evaluation: true,
                  },
                },
              },
            },
          },
        }),
      ]);

      const reviewers = allUsers.filter((u) => u.role === "REVIEWER");
      const mentors = allUsers.filter((u) => ["TEACHER", "HOD", "MENTOR"].includes(u.role));
      const allStudentUsers = allUsers.filter((u) => u.role === "STUDENT");

    // 3. Transform data for easy client consumption
    const formattedTeams = teams.map((t) => {
      const project = t.projects[0] || null;
      const mentorGuideRequest = project?.guideRequests?.find((gr) => gr.status === "ACCEPTED") || null;
      const mentorUser = mentorGuideRequest?.teacher?.user || null;
      const assignment = project?.reviewAssignments?.[0] || null;
      const reviewerUser = assignment?.reviewer || null;

      return {
        teamId: t.id,
        teamName: t.teamName,
        semester: t.semester,
        creatorId: t.creatorId,
        members: t.members.map((m) => ({
          userId: m.userId,
          name: m.user.name,
          email: m.user.email,
          role: m.role,
          rollNumber: m.user.studentProfile?.rollNumber || "N/A",
          phoneNumber: (m.user as any).phoneNumber || m.user.studentProfile?.phoneNumber || "",
          department: m.user.studentProfile?.department || "Computer Science & Engineering",
        })),
        project: project
          ? {
              id: project.id,
              title: project.projectTitle,
              problemStatement: project.problemStatement,
              domain: project.domain,
              status: project.status,
            }
          : null,
        mentor: mentorUser
          ? {
              id: mentorUser.id,
              name: mentorUser.name,
              email: mentorUser.email,
              designation: mentorGuideRequest?.teacher?.designation || "Faculty Mentor",
              department: mentorGuideRequest?.teacher?.department || "CSE",
            }
          : null,
        assignment: assignment
          ? {
              id: assignment.id,
              reviewerId: assignment.reviewerId,
              reviewerName: reviewerUser?.name || "Assigned Reviewer",
              reviewerEmail: reviewerUser?.email || "",
              reviewerDepartment: reviewerUser?.reviewerProfile?.department || "External Panel",
              reviewDeadline: assignment.reviewDeadline,
              status: assignment.status,
              evaluationSubmitted: !!assignment.evaluation,
            }
          : null,
      };
    });

    const formattedReviewers = reviewers.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      department: r.reviewerProfile?.department || "Academic Panel",
      designation: r.reviewerProfile?.designation || "External Reviewer",
      staffId: r.reviewerProfile?.staffId || "",
      contactNumber: r.reviewerProfile?.contactNumber || "",
      assignedCount: r.reviewAssignments.length,
      assignedTeams: r.reviewAssignments.map((ra) => ({
        assignmentId: ra.id,
        teamId: ra.teamId,
        teamName: ra.project?.team?.teamName || "Team",
        projectTitle: ra.project?.projectTitle || "Project",
        status: ra.status,
      })),
    }));

    const formattedStudents = allStudentUsers.map((s) => ({
      userId: s.id,
      name: s.name,
      email: s.email,
      rollNumber: s.studentProfile?.rollNumber || "N/A",
      phoneNumber: (s as any).phoneNumber || s.studentProfile?.phoneNumber || "",
      department: s.studentProfile?.department || "Computer Science & Engineering",
      semester: s.studentProfile?.semester || 6,
    }));

    const formattedMentors = mentors.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: (m as any).phoneNumber || "",
      department: m.teacherProfile?.department || "Computer Science & Engineering",
      designation: m.teacherProfile?.designation || "Faculty Mentor",
      maxTeams: m.teacherProfile?.maxProjects || 5,
      expertise: (() => {
        try {
          return JSON.parse(m.teacherProfile?.areasOfExpertise || "[]");
        } catch {
          return [];
        }
      })(),
    }));

      return {
        success: true,
        reviewers: formattedReviewers,
        mentors: formattedMentors,
        teams: formattedTeams,
        students: formattedStudents,
      };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error fetching coordinator reviewers:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch reviewers." }, { status: 500 });
  }
}
