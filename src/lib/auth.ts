import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies, headers } from "next/headers";
import { prisma } from "./prisma";
import { withTtlCache, invalidateTtlCache } from "./ttlCache";

const JWT_SECRET = process.env.JWT_SECRET || "nexus-academic-super-secure-key-2026-phase-1";
export const AUTH_COOKIE_NAME = "nexus_auth_token";
export const TAB_AUTH_HEADER = "x-tab-auth-token";

export type PortalKey = "student" | "mentor" | "reviewer" | "coordinator" | "internship-coordinator";

export const PORTAL_COOKIE_NAMES: Record<PortalKey, string> = {
  student: "nexus_auth_token_student",
  mentor: "nexus_auth_token_mentor",
  reviewer: "nexus_auth_token_reviewer",
  coordinator: "nexus_auth_token_coordinator",
  "internship-coordinator": "nexus_auth_token_internship_coordinator",
};

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

export function normalizePortalKey(value?: string | null): PortalKey | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (v === "student") return "student";
  if (v === "mentor" || v === "teacher") return "mentor";
  if (v === "reviewer") return "reviewer";
  if (v === "internship-coordinator" || v === "internship_coordinator" || v === "internship coordinator" || v === "internshipcoordinator") {
    return "internship-coordinator";
  }
  if (v === "coordinator" || v === "hod") return "coordinator";
  return null;
}

export function getPortalFromPath(pathOrUrl?: string | null): PortalKey | null {
  if (!pathOrUrl) return null;
  let pathname = pathOrUrl;
  try {
    if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
      pathname = new URL(pathOrUrl).pathname;
    }
  } catch {
    // Use raw string as pathname fallback
  }
  const clean = pathname.toLowerCase();
  if (clean.startsWith("/internship-coordinator")) return "internship-coordinator";
  if (clean.startsWith("/coordinator")) return "coordinator";
  if (clean.startsWith("/reviewer")) return "reviewer";
  if (clean.startsWith("/mentor")) return "mentor";
  if (clean.startsWith("/student")) return "student";
  return null;
}

export function getPortalForRole(role?: string | null): PortalKey {
  if (role === "INTERNSHIP_COORDINATOR") return "internship-coordinator";
  if (role === "COORDINATOR" || role === "HOD") return "coordinator";
  if (role === "REVIEWER") return "reviewer";
  if (role === "TEACHER" || role === "MENTOR") return "mentor";
  return "student";
}

export function doesRoleMatchPortal(role: string, portal: PortalKey): boolean {
  if (portal === "internship-coordinator") return role === "INTERNSHIP_COORDINATOR" || role === "COORDINATOR" || role === "HOD";
  if (portal === "coordinator") return role === "COORDINATOR" || role === "HOD";
  if (portal === "reviewer") return role === "REVIEWER";
  if (portal === "mentor") return role === "TEACHER" || role === "HOD";
  return role === "STUDENT";
}

export function formatSafeUser(user: any) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phoneNumber: user.phoneNumber || user.studentProfile?.phoneNumber || null,
    phone: user.phoneNumber || user.studentProfile?.phoneNumber || null,
    studentProfile: user.studentProfile
      ? {
          ...user.studentProfile,
          phoneNumber: user.studentProfile.phoneNumber || user.phoneNumber || null,
          phone: user.studentProfile.phoneNumber || user.phoneNumber || null,
          skills: JSON.parse(user.studentProfile.skills || "[]"),
        }
      : null,
    teacherProfile: user.teacherProfile
      ? {
          ...user.teacherProfile,
          areasOfExpertise: JSON.parse(user.teacherProfile.areasOfExpertise || "[]"),
        }
      : null,
    reviewerProfile: user.reviewerProfile
      ? {
          ...user.reviewerProfile,
          areasOfExpertise: JSON.parse(user.reviewerProfile.areasOfExpertise || "[]"),
        }
      : null,
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateSecureStudentPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let randomPart = "";
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Acad#${randomPart}!`;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

export function resolvePortalContext(portalHint?: PortalKey | null): PortalKey | null {
  if (portalHint) return portalHint;
  try {
    const headerStore = headers();
    const headerPortal = normalizePortalKey(headerStore.get("x-portal-role"));
    if (headerPortal) return headerPortal;
    const refererPortal = getPortalFromPath(headerStore.get("referer"));
    if (refererPortal) return refererPortal;
  } catch {
    // headers() may be unavailable outside request context
  }
  return null;
}

export function getSessionTokenPayload(portalHint?: PortalKey | null): TokenPayload | null {
  try {
    const cookieStore = cookies();
    const portal = resolvePortalContext(portalHint);

    let payload: TokenPayload | null = null;

    // Prioritize per-tab bearer token so two accounts can stay open in separate browser tabs safely
    try {
      const tabToken = headers().get(TAB_AUTH_HEADER)?.trim();
      const tabPayload = tabToken ? verifyToken(tabToken) : null;
      if (tabPayload?.userId && (!portal || doesRoleMatchPortal(tabPayload.role, portal))) {
        payload = tabPayload;
      }
    } catch {
      // headers() may be unavailable outside request context
    }

    if (!payload && portal) {
      const portalToken = cookieStore.get(PORTAL_COOKIE_NAMES[portal])?.value;
      const portalPayload = portalToken ? verifyToken(portalToken) : null;
      if (portalPayload?.userId && doesRoleMatchPortal(portalPayload.role, portal)) {
        payload = portalPayload;
      } else {
        const legacyToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
        const legacyPayload = legacyToken ? verifyToken(legacyToken) : null;
        if (legacyPayload?.userId && doesRoleMatchPortal(legacyPayload.role, portal)) {
          payload = legacyPayload;
        }
      }
    } else if (!payload) {
      const legacyToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;
      const legacyPayload = legacyToken ? verifyToken(legacyToken) : null;
      if (legacyPayload?.userId) {
        payload = legacyPayload;
      } else {
        for (const key of ["coordinator", "internship-coordinator", "reviewer", "mentor", "student"] as PortalKey[]) {
          const token = cookieStore.get(PORTAL_COOKIE_NAMES[key])?.value;
          const candidate = token ? verifyToken(token) : null;
          if (candidate?.userId) {
            payload = candidate;
            break;
          }
        }
      }
    }

    return payload?.userId ? payload : null;
  } catch {
    return null;
  }
}

export function getProfileIncludeForRole(role?: string | null) {
  if (role === "STUDENT") return { studentProfile: true } as const;
  if (role === "REVIEWER") return { reviewerProfile: true } as const;
  if (role === "TEACHER" || role === "HOD" || role === "MENTOR" || role === "COORDINATOR" || role === "INTERNSHIP_COORDINATOR") {
    return { teacherProfile: true } as const;
  }
  return {
    studentProfile: true,
    teacherProfile: true,
    reviewerProfile: true,
  } as const;
}

const globalForAuthCache = globalThis as unknown as {
  __phLastKnownUsers?: Map<string, ReturnType<typeof formatSafeUser>>;
};

function getLastKnownUsers(): Map<string, ReturnType<typeof formatSafeUser>> {
  if (!globalForAuthCache.__phLastKnownUsers) {
    globalForAuthCache.__phLastKnownUsers = new Map();
  }
  return globalForAuthCache.__phLastKnownUsers;
}

function buildFallbackSafeUser(payload: TokenPayload) {
  return {
    id: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    phoneNumber: null,
    phone: null,
    studentProfile: null,
    teacherProfile: null,
    reviewerProfile: null,
  };
}

export function invalidateSessionUserCache(userId?: string) {
  if (userId) {
    invalidateTtlCache(`session-user:${userId}:`);
    getLastKnownUsers().delete(userId);
    return;
  }
  invalidateTtlCache("session-user:");
  getLastKnownUsers().clear();
}

export async function getSessionUser(
  portalHint?: PortalKey | null,
  options?: { throwOnDbError?: boolean }
) {
  const payload = getSessionTokenPayload(portalHint);
  if (!payload?.userId) return null;

  try {
    const cacheKey = `session-user:${payload.userId}:${payload.role}`;
    return await withTtlCache(cacheKey, 20000, async () => {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: getProfileIncludeForRole(payload.role),
      });

      if (!user) {
        getLastKnownUsers().delete(payload.userId);
        return null;
      }

      const safeUser = formatSafeUser(user);
      getLastKnownUsers().set(payload.userId, safeUser);
      return safeUser;
    });
  } catch (err) {
    const cached = getLastKnownUsers().get(payload.userId);
    if (cached) {
      console.error("Error getting session user (using cached user fallback):", err);
      return cached;
    }
    if (options?.throwOnDbError) {
      console.error("Error getting session user:", err);
      throw err;
    }
    console.error("Error getting session user (using verified token fallback):", err);
    return buildFallbackSafeUser(payload);
  }
}
