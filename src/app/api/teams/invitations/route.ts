import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withTtlCache } from "@/lib/ttlCache";

export async function GET() {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await withTtlCache(`invites:${session.userId}`, 15000, async () => {
      const [incoming, outgoing] = await Promise.all([
        prisma.teamInvitation.findMany({
          where: { receiverId: session.userId },
          select: {
            id: true,
            teamId: true,
            semester: true,
            senderId: true,
            status: true,
            createdAt: true,
            team: {
              select: {
                teamName: true,
                _count: { select: { members: true } },
              },
            },
            sender: {
              select: {
                name: true,
                email: true,
                studentProfile: {
                  select: { rollNumber: true, skills: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.teamInvitation.findMany({
          where: { senderId: session.userId },
          select: {
            id: true,
            teamId: true,
            semester: true,
            receiverId: true,
            status: true,
            createdAt: true,
            team: {
              select: { teamName: true },
            },
            receiver: {
              select: {
                name: true,
                email: true,
                studentProfile: {
                  select: { rollNumber: true, skills: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
      ]);

      const formattedIncoming = incoming.map((inv) => ({
        id: inv.id,
        teamId: inv.teamId,
        teamName: inv.team.teamName,
        semester: inv.semester,
        senderId: inv.senderId,
        senderName: inv.sender.name,
        senderEmail: inv.sender.email,
        senderRoll: inv.sender.studentProfile?.rollNumber || "N/A",
        senderSkills: JSON.parse(inv.sender.studentProfile?.skills || "[]"),
        status: inv.status,
        createdAt: inv.createdAt.toISOString(),
        currentMembersCount: inv.team._count.members,
      }));

      const formattedOutgoing = outgoing.map((inv) => ({
        id: inv.id,
        teamId: inv.teamId,
        teamName: inv.team.teamName,
        semester: inv.semester,
        receiverId: inv.receiverId,
        receiverName: inv.receiver.name,
        receiverEmail: inv.receiver.email,
        receiverRoll: inv.receiver.studentProfile?.rollNumber || "N/A",
        receiverSkills: JSON.parse(inv.receiver.studentProfile?.skills || "[]"),
        status: inv.status,
        createdAt: inv.createdAt.toISOString(),
      }));

      return {
        incoming: formattedIncoming,
        outgoing: formattedOutgoing,
      };
    });

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("Invitations GET error:", error);
    return NextResponse.json({ error: "Failed to fetch invitations" }, { status: 500 });
  }
}
