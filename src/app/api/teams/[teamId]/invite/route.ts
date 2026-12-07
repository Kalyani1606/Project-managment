import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendAcademicEmail } from "@/lib/email";
import { ensureTeamJoinCode, findTeamByKey } from "@/lib/teamDb";
import { invalidateTtlCache } from "@/lib/ttlCache";

export async function POST(
  request: Request,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { teamId } = params;
    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3001";
    const body = await request.json();
    const targetUserId = body?.targetUserId ? String(body.targetUserId).trim() : "";
    const rawEmail = body?.email ? String(body.email).trim().toLowerCase() : "";
    const expectedEmail = body?.expectedEmail ? String(body.expectedEmail).trim().toLowerCase() : "";

    if (expectedEmail && session.email.toLowerCase() !== expectedEmail) {
      return NextResponse.json(
        {
          error: `This tab's session switched to ${session.name} (${session.email}). Synced view to active account — please retry.`,
          sessionMismatch: true,
        },
        { status: 409 }
      );
    }

    if (!targetUserId && !rawEmail) {
      return NextResponse.json(
        { error: "Please enter a teammate email address or select a student to invite." },
        { status: 400 }
      );
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid university email address." },
        { status: 400 }
      );
    }

    // 1. Verify team and permission (supports UUID id or teamName)
    const team = await findTeamByKey(teamId);

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const isCreator =
      team.creatorId === session.id ||
      team.creator.email.toLowerCase() === session.email.toLowerCase();

    if (!isCreator) {
      return NextResponse.json(
        { error: "Only the team creator can send project invitations." },
        { status: 403 }
      );
    }

    const joinCode = await ensureTeamJoinCode(team);

    // 2. Locate target student by userId or case-insensitive email
    const targetUser = targetUserId
      ? await prisma.user.findUnique({
          where: { id: targetUserId },
          include: { studentProfile: true },
        })
      : await prisma.user.findFirst({
          where: {
            email: {
              equals: rawEmail,
              mode: "insensitive",
            },
          },
          include: { studentProfile: true },
        });

    if (!targetUser) {
      // Student has not registered an account yet: dispatch invite email containing the team join code
      const emailResult = await sendAcademicEmail({
        toEmail: rawEmail,
        studentName: rawEmail.split("@")[0] || "Student",
        inviterName: session.name,
        teamName: team.teamName,
        joinCode,
        semester: team.semester,
        baseUrl: origin,
        actionUrl: `/student/team`,
        subject: `Project Team Invitation: "${team.teamName}" from ${session.name}`,
        emailType: "TEAM_INVITATION",
      });

      return NextResponse.json({
        success: true,
        emailOnly: true,
        deliveredVia: emailResult.deliveredVia,
        joinCode,
        message: `Invitation email sent to ${rawEmail}. Since they haven't registered yet, share team join code ${joinCode} so they can join directly after signing up.`,
        invitation: {
          id: `EMAIL-${Date.now()}`,
          receiverName: rawEmail.split("@")[0] || "Invited Student",
          receiverEmail: rawEmail,
          email: rawEmail,
          receiverRoll: "Unregistered",
          status: "PENDING",
        },
      });
    }

    if (targetUser.id === session.id) {
      return NextResponse.json(
        { error: "You are already the team leader of this team." },
        { status: 400 }
      );
    }

    // 3. Check if already an accepted member
    const isAlreadyMember = team.members.some(
      (m) => m.userId === targetUser.id && m.status === "ACCEPTED"
    );
    if (isAlreadyMember) {
      return NextResponse.json(
        { error: `${targetUser.name} is already a member of this team.` },
        { status: 400 }
      );
    }

    // 4. Check existing pending invitation
    const existingInvite = await prisma.teamInvitation.findFirst({
      where: {
        teamId: team.id,
        receiverId: targetUser.id,
        status: "PENDING",
      },
    });

    if (existingInvite) {
      return NextResponse.json(
        { error: `An invitation is already pending for ${targetUser.email}.` },
        { status: 400 }
      );
    }

    // 5. Create TeamInvitation record in database
    const invitation = await prisma.teamInvitation.create({
      data: {
        teamId: team.id,
        senderId: session.id,
        receiverId: targetUser.id,
        semester: team.semester,
        status: "PENDING",
      },
    });

    // 6. Create Notification in database for invited student
    await prisma.notification.create({
      data: {
        userId: targetUser.id,
        type: "TEAM_INVITE",
        title: `Team Invitation from ${session.name}`,
        message: `${session.name} invited you to join team "${team.teamName}" (Semester ${team.semester}). Accept below or use join code ${joinCode}.`,
        link: `/student/team?inviteId=${invitation.id}`,
        metadata: JSON.stringify({
          invitationId: invitation.id,
          teamId: team.id,
          teamName: team.teamName,
          joinCode,
          senderName: session.name,
          semester: team.semester,
        }),
      },
    });

    // 7. Dispatch notification email to student's college email with Accept/Reject portal links
    const emailResult = await sendAcademicEmail({
      recipientId: targetUser.id,
      toEmail: targetUser.email,
      studentName: targetUser.name,
      inviterName: session.name,
      teamName: team.teamName,
      joinCode,
      semester: team.semester,
      baseUrl: origin,
      actionUrl: `/student/team?inviteId=${invitation.id}&decision=accept`,
      rejectUrl: `/student/team?inviteId=${invitation.id}&decision=reject`,
      subject: `Project Team Invitation: "${team.teamName}" from ${session.name}`,
      emailType: "TEAM_INVITATION",
    });

    invalidateTtlCache("teams:");
    invalidateTtlCache("notifications:");

    return NextResponse.json({
      success: true,
      deliveredVia: emailResult.deliveredVia,
      joinCode,
      message: `Invitation sent to ${targetUser.name} (${targetUser.email})!`,
      invitation: {
        id: invitation.id,
        receiverId: targetUser.id,
        receiverName: targetUser.name,
        receiverEmail: targetUser.email,
        email: targetUser.email,
        receiverRoll: targetUser.studentProfile?.rollNumber || "N/A",
        phone: targetUser.studentProfile?.phoneNumber || targetUser.phoneNumber || null,
        phoneNumber: targetUser.studentProfile?.phoneNumber || targetUser.phoneNumber || null,
        skills: JSON.parse(targetUser.studentProfile?.skills || "[]"),
        status: "PENDING",
      },
    });
  } catch (error: any) {
    console.error("Team invite error:", error);
    return NextResponse.json({ error: error.message || "Failed to send invitation" }, { status: 500 });
  }
}
