import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getSessionUser,
  getProfileIncludeForRole,
  normalizePortalKey,
  resolvePortalContext,
  PortalKey,
  PORTAL_COOKIE_NAMES,
  signToken,
  formatSafeUser,
} from "@/lib/auth";

const DEMO_PORTAL_EMAILS: Record<PortalKey, string> = {
  student: "24btice186@gcu.edu.in",
  mentor: "kalyanivilas990@gcu.edu.in",
  reviewer: "455btit@gcu.edu.in",
  coordinator: "coordinator@college.edu",
  "internship-coordinator": "coordinator@college.edu",
};

const PORTAL_ROLE_FILTERS: Record<PortalKey, string[]> = {
  student: ["STUDENT"],
  mentor: ["TEACHER", "HOD"],
  reviewer: ["REVIEWER"],
  coordinator: ["COORDINATOR", "HOD"],
  "internship-coordinator": ["INTERNSHIP_COORDINATOR", "COORDINATOR", "HOD"],
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const portal = resolvePortalContext(normalizePortalKey(searchParams.get("portal")));
    const auto = searchParams.get("auto") === "1";

    const user = await getSessionUser(portal, { throwOnDbError: true });
    if (user) {
      return NextResponse.json({ authenticated: true, user });
    }

    if (portal && auto) {
      const profileInclude = getProfileIncludeForRole(PORTAL_ROLE_FILTERS[portal][0]);
      const candidates = await prisma.user.findMany({
        where: {
          OR: [
            { email: DEMO_PORTAL_EMAILS[portal] },
            { role: { in: PORTAL_ROLE_FILTERS[portal] } },
          ],
        },
        take: 2,
        include: profileInclude,
      });

      const demoUser =
        candidates.find((u) => u.email === DEMO_PORTAL_EMAILS[portal]) || candidates[0] || null;

      if (demoUser) {
        const token = signToken({
          userId: demoUser.id,
          email: demoUser.email,
          role: demoUser.role,
          name: demoUser.name,
        });

        const response = NextResponse.json({
          authenticated: true,
          autoSignedIn: true,
          user: formatSafeUser(demoUser),
        });

        response.cookies.set({
          name: PORTAL_COOKIE_NAMES[portal],
          value: token,
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 7 * 24 * 60 * 60,
          path: "/",
        });

        return response;
      }
    }

    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  } catch (error) {
    console.error("Auth /me error:", error);
    return NextResponse.json({ authenticated: false, user: null, error: "Temporary auth verification failure" }, { status: 503 });
  }
}
