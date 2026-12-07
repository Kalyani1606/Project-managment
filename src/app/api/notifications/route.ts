import { NextResponse } from "next/server";
import { getSessionTokenPayload } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateTtlCache, withTtlCache } from "@/lib/ttlCache";

export async function GET() {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await withTtlCache(`notifications:${session.userId}`, 20000, async () => {
      const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: { userId: session.userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        prisma.notification.count({
          where: {
            userId: session.userId,
            read: false,
          },
        }),
      ]);

      const formatted = notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        metadata: n.metadata ? JSON.parse(n.metadata) : null,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
      }));

      return {
        notifications: formatted,
        unreadCount,
      };
    });

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Notifications GET error:", error);
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = getSessionTokenPayload();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { notificationId, markAll } = body;

    if (markAll) {
      await prisma.notification.updateMany({
        where: {
          userId: session.userId,
          read: false,
        },
        data: { read: true },
      });
      invalidateTtlCache(`notifications:${session.userId}`);
      return NextResponse.json({ success: true, message: "All notifications marked as read" });
    }

    if (notificationId) {
      await prisma.notification.update({
        where: {
          id: notificationId,
          userId: session.userId,
        },
        data: { read: true },
      });
      invalidateTtlCache(`notifications:${session.userId}`);
      return NextResponse.json({ success: true, message: "Notification marked as read" });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error: any) {
    console.error("Notifications PATCH error:", error);
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}
