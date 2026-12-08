import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_MENTOR_TEAMS, formatAssignedTeamId, parseTeamSequenceFromLabel } from "@/lib/teamCode";
import { getTeamLiteratureMetaMap } from "@/lib/teamDb";
import { invalidateTtlCache, withTtlCache } from "@/lib/ttlCache";

// GET /api/mentor/teams - Get all student teams and guide requests for logged-in teacher
export async function GET() {
  try {
    const session = getSessionTokenPayload("mentor");
    if (!session || !["TEACHER", "HOD"].includes(session.role)) {
      return NextResponse.json({ error: "Unauthorized. Teacher access required." }, { status: 401 });
    }

    const result = await withTtlCache(`mentor:teams:${session.userId}`, 30000, async () => {
      const teacherProfile = await prisma.teacherProfile.findUnique({
        where: { userId: session.userId },
      });

      if (!teacherProfile) {
        return { error: "Teacher profile not found.", status: 404 as const };
      }

      // Fetch all guide requests for this teacher
      const guideRequests = await prisma.guideRequest.findMany({
        where: {
          teacherId: teacherProfile.id,
        },
        include: {
          project: {
            include: {
              team: {
                include: {
                  creator: {
                    include: { studentProfile: true },
                  },
                  members: {
                    include: {
                      user: {
                        include: { studentProfile: true },
                      },
                    },
                  },
                },
              },
            },
          },
          requestedBy: true,
        },
        orderBy: { createdAt: "desc" },
      });

      const literatureMap = await getTeamLiteratureMetaMap(
        guideRequests.map((gr) => gr.project.team.id)
      );

      const teams = guideRequests.map((gr) => {
        const litMeta = literatureMap.get(gr.project.team.id);
        return {
          requestId: gr.id,
          roleType: gr.roleType,
          mentorStatus: gr.status,
          projectId: gr.project.id,
          projectTitle: gr.project.projectTitle,
          problemStatement: gr.project.problemStatement,
          description: gr.project.description,
          shortDescription: litMeta?.shortDescription || gr.project.description || "",
          domainReason: litMeta?.domainReason || "",
          domain: gr.project.domain,
          technologies: JSON.parse(gr.project.technologies || "[]"),
          researchPapers: litMeta?.researchPapers || [],
          basePaper: litMeta?.basePaper || null,
          documents: litMeta?.projectDocuments || [],
          projectDiary: litMeta?.projectDiary || [],
          projectStatus: gr.project.status,
          semester: gr.project.semester,
          createdAt: gr.createdAt.toISOString(),
          team: {
            id: gr.project.team.id,
            teamName: gr.project.team.teamName,
            creatorName: gr.project.team.creator.name,
            creatorEmail: gr.project.team.creator.email,
            creatorPhone: gr.project.team.creator.studentProfile?.phoneNumber || gr.project.team.creator.phoneNumber || null,
            members: gr.project.team.members.map((m) => ({
              id: m.id,
              userId: m.userId,
              name: m.user.name,
              email: m.user.email,
              phone: m.user.studentProfile?.phoneNumber || m.user.phoneNumber || null,
              phoneNumber: m.user.studentProfile?.phoneNumber || m.user.phoneNumber || null,
              rollNumber: m.user.studentProfile?.rollNumber || "N/A",
              semester: m.user.studentProfile?.semester || gr.project.semester,
              department: m.user.studentProfile?.department || "CSE",
              role: m.role,
            })),
          },
        };
      });

      const assignedCount = teams.filter((t) => t.mentorStatus === "ACCEPTED").length;

      const enrichedTeams = teams.map((item) => {
        const explicitSeq = parseTeamSequenceFromLabel(item.team.teamName);
        const assignedTeamId = formatAssignedTeamId(
          {
            ...item.team,
            sequenceNumber: explicitSeq,
            mentorName: session.name,
            mentorStatus: item.mentorStatus === "ACCEPTED" ? "Accepted" : "Pending",
          },
          { mentorName: item.mentorStatus === "ACCEPTED" ? session.name : "" }
        );
        return {
          ...item,
          assignedTeamId,
          sequenceNumber: explicitSeq,
        };
      });

      return {
        status: 200 as const,
        data: {
          teacher: {
            id: teacherProfile.id,
            userId: session.userId,
            name: session.name,
            email: session.email,
            department: teacherProfile.department,
            designation: teacherProfile.designation,
          },
          activeAssignedCount: assignedCount,
          maxMentorTeams: MAX_MENTOR_TEAMS,
          assignedTeams: enrichedTeams.filter((t) => t.mentorStatus === "ACCEPTED"),
          pendingRequests: enrichedTeams.filter((t) => t.mentorStatus === "PENDING"),
          allRequests: enrichedTeams,
        },
      };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error: any) {
    console.error("Mentor teams GET error:", error);
    return NextResponse.json({ error: "Failed to fetch mentor teams" }, { status: 500 });
  }
}

// POST /api/mentor/teams - Accept or Reject a guide request
export async function POST(request: Request) {
  try {
    const session = getSessionTokenPayload("mentor");
    if (!session || !["TEACHER", "HOD"].includes(session.role)) {
      return NextResponse.json({ error: "Unauthorized. Teacher access required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { requestId, teamId, action } = body; // action: "ACCEPT" | "REJECT"

    if ((!requestId && !teamId) || !["ACCEPT", "REJECT"].includes(action)) {
      return NextResponse.json({ error: "Invalid request parameters." }, { status: 400 });
    }

    const newStatus = action === "ACCEPT" ? "ACCEPTED" : "REJECTED";

    const teacherProfile = await prisma.teacherProfile.findUnique({
      where: { userId: session.userId },
    });

    let targetRequest = requestId
      ? await prisma.guideRequest.findUnique({
          where: { id: requestId },
          select: { id: true, teacherId: true, projectId: true, status: true },
        })
      : null;

    if (!targetRequest && teamId && teacherProfile) {
      targetRequest =
        (await prisma.guideRequest.findFirst({
          where: {
            teacherId: teacherProfile.id,
            status: "PENDING",
            project: { teamId: String(teamId) },
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, teacherId: true, projectId: true, status: true },
        })) ||
        (await prisma.guideRequest.findFirst({
          where: {
            teacherId: teacherProfile.id,
            project: { teamId: String(teamId) },
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, teacherId: true, projectId: true, status: true },
        }));
    }

    if (!targetRequest) {
      return NextResponse.json({ error: "Guide request not found." }, { status: 404 });
    }

    if (teacherProfile && targetRequest.teacherId !== teacherProfile.id) {
      return NextResponse.json({ error: "This supervision request belongs to another faculty mentor." }, { status: 403 });
    }

    if (action === "ACCEPT") {
      const activeCount = await prisma.guideRequest.findMany({
        where: {
          teacherId: targetRequest.teacherId,
          status: "ACCEPTED",
          projectId: { not: targetRequest.projectId },
        },
        distinct: ["projectId"],
        select: { projectId: true },
      });
      if (activeCount.length >= MAX_MENTOR_TEAMS) {
        return NextResponse.json(
          {
            error: `Maximum capacity reached: You already guide ${activeCount.length}/${MAX_MENTOR_TEAMS} teams. No more than ${MAX_MENTOR_TEAMS} teams can be assigned to a mentor.`,
          },
          { status: 400 }
        );
      }
    }

    const updatedRequest = await prisma.guideRequest.update({
      where: { id: targetRequest.id },
      data: { status: newStatus },
      include: {
        project: {
          include: {
            team: {
              include: {
                members: true,
              },
            },
          },
        },
      },
    });

    // Send notifications to team members in one batch (non-blocking)
    if (updatedRequest.project.team.members.length > 0) {
      try {
        await prisma.notification.createMany({
          data: updatedRequest.project.team.members.map((member) => ({
            userId: member.userId,
            type: "GUIDE_REQUEST",
            title: `Guide Request ${action === "ACCEPT" ? "Accepted" : "Declined"}`,
            message: `${session.name} ${action === "ACCEPT" ? "accepted" : "declined"} the request to guide project "${updatedRequest.project.projectTitle}".`,
            link: `/student/projects/${updatedRequest.project.id}`,
          })),
        });
      } catch (notifErr) {
        console.error("Failed to create guide request response notifications:", notifErr);
      }
    }

    invalidateTtlCache("teams:");
    invalidateTtlCache("coordinator:");
    invalidateTtlCache("mentor:");
    invalidateTtlCache("notifications:");
    invalidateTtlCache("staff:");

    return NextResponse.json({
      success: true,
      message: `Guide request ${action === "ACCEPT" ? "accepted" : "rejected"} successfully.`,
      request: updatedRequest,
    });
  } catch (error: any) {
    console.error("Mentor teams POST error:", error);
    return NextResponse.json({ error: "Failed to respond to guide request" }, { status: 500 });
  }
}
