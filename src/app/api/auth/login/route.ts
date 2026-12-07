import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  comparePassword,
  signToken,
  AUTH_COOKIE_NAME,
  PORTAL_COOKIE_NAMES,
  getPortalForRole,
  normalizePortalKey,
  formatSafeUser,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, selectedRole } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter your college email and password." },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Find user by email
    const user = await prisma.user.findUnique({
      where: { email: trimmedEmail },
      include: {
        studentProfile: true,
        teacherProfile: true,
        reviewerProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid college email or password. Please verify your credentials." },
        { status: 401 }
      );
    }

    // 2. Validate password
    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid college email or password. Please verify your credentials." },
        { status: 401 }
      );
    }

    // 3. Validate against selectedRole strictly so roles cannot silently cross-login
    if (selectedRole) {
      const normalizedSelected = String(selectedRole).trim().toUpperCase();
      const roleErrorForAccount = () => {
        if (user.role === "STUDENT") {
          return "This email is registered as a Student account. Please select 'Student' above to sign in.";
        }
        if (user.role === "REVIEWER") {
          return "This email is registered as a Reviewer account. Please select 'Reviewer' above to sign in.";
        }
        if (user.role === "TEACHER" || user.role === "MENTOR") {
          return "This email is registered as a Faculty Mentor account. Please select 'Mentor' above to sign in.";
        }
        if (user.role === "INTERNSHIP_COORDINATOR") {
          return "This email is registered as an Internship Coordinator account. Please select 'Intern Coord.' above to sign in.";
        }
        if (user.role === "COORDINATOR" || user.role === "HOD") {
          return "This email is registered as a Coordinator account. Please select 'Coordinator' above to sign in.";
        }
        return "Selected role does not match your registered account role.";
      };

      const roleMatchesSelection =
        (normalizedSelected === "STUDENT" && user.role === "STUDENT") ||
        ((normalizedSelected === "MENTOR" || normalizedSelected === "TEACHER") &&
          ["TEACHER", "HOD", "MENTOR"].includes(user.role)) ||
        (normalizedSelected === "COORDINATOR" &&
          ["COORDINATOR", "HOD"].includes(user.role)) ||
        (normalizedSelected === "INTERNSHIP_COORDINATOR" &&
          ["INTERNSHIP_COORDINATOR", "COORDINATOR", "HOD"].includes(user.role)) ||
        (normalizedSelected === "REVIEWER" && user.role === "REVIEWER");

      if (!roleMatchesSelection) {
        return NextResponse.json({ error: roleErrorForAccount() }, { status: 400 });
      }
    }

    // 4. Generate JWT
    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    // 5. Build response with per-portal HTTP-only cookie + legacy cookie
    const response = NextResponse.json({
      success: true,
      message: "Authentication successful",
      user: formatSafeUser(user),
      sessionToken: token,
    });

    const portalKey = normalizePortalKey(selectedRole) || getPortalForRole(user.role);
    const cookieOptions = {
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    };

    response.cookies.set({
      name: PORTAL_COOKIE_NAMES[portalKey],
      ...cookieOptions,
    });
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      ...cookieOptions,
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during login. Please try again." },
      { status: 500 }
    );
  }
}
