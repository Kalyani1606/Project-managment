import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateCollegeEmail } from "@/lib/collegeEmailValidator";
import { sendAcademicEmail } from "@/lib/email";
import {
  normalizePhoneNumber,
  generateSixDigitOtp,
  hashOtpCode,
  sendSmsOtp,
} from "@/lib/otp";

const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Student",
  MENTOR: "Faculty Mentor",
  TEACHER: "Faculty Mentor",
  REVIEWER: "Reviewer",
  COORDINATOR: "Academic Coordinator",
  INTERNSHIP_COORDINATOR: "Internship Coordinator",
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      rollNumber,
      semester,
      collegeEmail,
      role,
      mobileNumber,
      phoneNumber,
      phone,
    } = body;

    const normalizedRole = (role || "STUDENT").toString().trim().toUpperCase();
    const roleLabel = ROLE_LABELS[normalizedRole] || "Portal User";
    const trimmedName = (name || "").trim();
    const trimmedEmail = (collegeEmail || "").trim().toLowerCase();
    const rawPhone = (mobileNumber || phoneNumber || phone || "").trim();

    if (!trimmedName || !trimmedEmail || !rawPhone) {
      return NextResponse.json(
        { error: "Please provide Full Name, Gmail/Email address, and Mobile Number." },
        { status: 400 }
      );
    }

    const emailValidation = validateCollegeEmail(trimmedEmail);
    if (!emailValidation.isValid) {
      return NextResponse.json(
        { error: emailValidation.error || "Invalid email address." },
        { status: 400 }
      );
    }

    const phoneCheck = normalizePhoneNumber(rawPhone);
    if (!phoneCheck.isValid) {
      return NextResponse.json(
        { error: phoneCheck.error || "Invalid mobile number." },
        { status: 400 }
      );
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email: trimmedEmail },
    });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    if (normalizedRole === "STUDENT") {
      if (!rollNumber || !semester) {
        return NextResponse.json(
          { error: "Please provide your Roll Number / USN and Semester." },
          { status: 400 }
        );
      }
      const trimmedRoll = rollNumber.trim().toUpperCase();
      const parsedSemester = parseInt(semester, 10);
      if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
        return NextResponse.json(
          { error: "Semester must be between 1 and 8." },
          { status: 400 }
        );
      }
      const existingRoll = await prisma.studentProfile.findUnique({
        where: { rollNumber: trimmedRoll },
      });
      if (existingRoll) {
        return NextResponse.json(
          {
            error: `The Roll Number / USN "${trimmedRoll}" is already registered. Please sign in instead.`,
          },
          { status: 409 }
        );
      }
    }

    // Enforce short 15-second cooldown against accidental double-submissions
    const recentOtp = await prisma.registrationOtp.findFirst({
      where: {
        email: trimmedEmail,
        role: normalizedRole,
        verifiedAt: null,
        createdAt: { gt: new Date(Date.now() - 15 * 1000) },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recentOtp) {
      return NextResponse.json(
        { error: "Verification OTPs were just sent. Please wait a few seconds before resending." },
        { status: 429 }
      );
    }

    // Generate two distinct 6-digit OTPs: one for Mobile SMS and one for Email
    const mobileOtp = generateSixDigitOtp();
    const emailOtp = generateSixDigitOtp();

    const dualHashPayload = JSON.stringify({
      mobile: hashOtpCode(mobileOtp, trimmedEmail, phoneCheck.normalized),
      email: hashOtpCode(emailOtp, trimmedEmail, phoneCheck.normalized),
    });

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const [emailResult, smsResult] = await Promise.all([
      sendAcademicEmail({
        toEmail: trimmedEmail,
        studentName: trimmedName,
        otp: emailOtp,
        roleLabel,
        subject: `Project Hub Email Verification OTP (${emailOtp}) — ${roleLabel}`,
        emailType: "REGISTRATION_OTP",
      }),
      sendSmsOtp({
        toPhone: phoneCheck.normalized,
        otp: mobileOtp,
        name: trimmedName,
        roleLabel,
      }),
    ]);

    const emailChannel = emailResult.deliveredVia || "DEV_MAILBOX";
    const smsChannel = smsResult.channel || "DEV_SMS";

    const otpRecord = await prisma.registrationOtp.create({
      data: {
        email: trimmedEmail,
        phoneNumber: phoneCheck.normalized,
        role: normalizedRole,
        otpHash: dualHashPayload,
        emailChannel,
        smsChannel,
        expiresAt,
      },
    });

    const isNonProd = process.env.NODE_ENV !== "production";

    return NextResponse.json({
      success: true,
      otpSessionId: otpRecord.id,
      email: trimmedEmail,
      phoneNumber: phoneCheck.normalized,
      expiresInSeconds: 600,
      emailChannel,
      smsChannel,
      ...(isNonProd && smsChannel === "DEV_SMS" ? { devMobileOtpPreview: mobileOtp } : {}),
      ...(isNonProd && emailChannel === "DEV_MAILBOX" ? { devEmailOtpPreview: emailOtp } : {}),
      message: `Verification OTPs sent to ${phoneCheck.normalized} and ${trimmedEmail}.`,
    });
  } catch (error: any) {
    console.error("Send registration OTP error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send verification OTPs. Please try again." },
      { status: 500 }
    );
  }
}
