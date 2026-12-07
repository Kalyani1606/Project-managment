import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateTtlCache } from "@/lib/ttlCache";
import { hashPassword, generateSecureStudentPassword } from "@/lib/auth";
import { validateCollegeEmail } from "@/lib/collegeEmailValidator";
import { sendAcademicEmail } from "@/lib/email";
import { normalizePhoneNumber, verifyOtpHash } from "@/lib/otp";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      rollNumber,
      semester,
      collegeEmail,
      department,
      designation,
      password,
      role,
      mobileNumber,
      phoneNumber,
      phone,
      otp,
      mobileOtp,
      emailOtp,
      otpSessionId,
    } = body;
    const rawPhone = (mobileNumber || phoneNumber || phone || "").trim();
    const normalizedRole = (role || "STUDENT").toString().trim().toUpperCase();
    const isCoordinator = normalizedRole === "COORDINATOR";
    const isInternshipCoordinator = normalizedRole === "INTERNSHIP_COORDINATOR";
    const isMentor = normalizedRole === "MENTOR" || normalizedRole === "TEACHER";
    const isReviewer = normalizedRole === "REVIEWER";

    const trimmedEmail = (collegeEmail || "").trim().toLowerCase();
    const phoneCheck = normalizePhoneNumber(rawPhone);

    if (!phoneCheck.isValid) {
      return NextResponse.json(
        { error: phoneCheck.error || "Please provide a valid mobile number." },
        { status: 400 }
      );
    }

    const userPhone = phoneCheck.normalized;

    // Require and verify 6-digit Mobile OTP and 6-digit Email OTP
    const cleanMobileOtp = (mobileOtp || otp || "").toString().trim();
    const cleanEmailOtp = (emailOtp || otp || "").toString().trim();
    if (!/^\d{6}$/.test(cleanMobileOtp) || !/^\d{6}$/.test(cleanEmailOtp)) {
      return NextResponse.json(
        { error: "Please enter both 6-digit OTPs sent to your Mobile Number and Email address." },
        { status: 400 }
      );
    }

    const otpRecord = otpSessionId
      ? await prisma.registrationOtp.findUnique({ where: { id: String(otpSessionId) } })
      : await prisma.registrationOtp.findFirst({
          where: { email: trimmedEmail, phoneNumber: userPhone, role: normalizedRole, verifiedAt: null },
          orderBy: { createdAt: "desc" },
        });

    if (
      !otpRecord ||
      otpRecord.email !== trimmedEmail ||
      otpRecord.phoneNumber !== userPhone ||
      otpRecord.role !== normalizedRole
    ) {
      return NextResponse.json(
        { error: "OTP session not found or does not match your email/mobile number. Please request new OTPs." },
        { status: 400 }
      );
    }

    if (otpRecord.verifiedAt) {
      return NextResponse.json(
        { error: "These OTPs have already been used. Please request new OTPs if needed." },
        { status: 400 }
      );
    }

    if (otpRecord.expiresAt <= new Date()) {
      return NextResponse.json(
        { error: "Verification OTPs have expired. Please click Resend OTPs." },
        { status: 400 }
      );
    }

    if (otpRecord.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many incorrect OTP attempts. Please request new OTPs." },
        { status: 429 }
      );
    }

    let mobileHash = otpRecord.otpHash;
    let emailHash = otpRecord.otpHash;
    try {
      const parsed = JSON.parse(otpRecord.otpHash);
      if (parsed && typeof parsed.mobile === "string" && typeof parsed.email === "string") {
        mobileHash = parsed.mobile;
        emailHash = parsed.email;
      }
    } catch {
      // Legacy single-hash format fallback
    }

    const mobileValid = verifyOtpHash(cleanMobileOtp, trimmedEmail, userPhone, mobileHash);
    const emailValid = verifyOtpHash(cleanEmailOtp, trimmedEmail, userPhone, emailHash);

    if (!mobileValid || !emailValid) {
      await prisma.registrationOtp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      const mismatchMsg =
        !mobileValid && !emailValid
          ? "Both Mobile OTP and Email OTP are invalid. Please check your SMS and Gmail inbox."
          : !mobileValid
            ? "Invalid Mobile OTP. Please check the 6-digit code sent to your phone number."
            : "Invalid Email OTP. Please check the 6-digit code sent to your Gmail / email.";
      return NextResponse.json({ error: mismatchMsg }, { status: 400 });
    }

    // 0a. Reviewer Registration Flow
    if (isReviewer) {
      if (!name || !collegeEmail) {
        return NextResponse.json(
          { error: "Please provide your Name and College Email." },
          { status: 400 }
        );
      }

      const emailValidation = validateCollegeEmail(trimmedEmail);
      if (!emailValidation.isValid) {
        return NextResponse.json(
          { error: emailValidation.error || "Invalid reviewer email address." },
          { status: 400 }
        );
      }

      const existingEmail = await prisma.user.findUnique({ where: { email: trimmedEmail } });
      if (existingEmail) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in instead." },
          { status: 409 }
        );
      }

      const rawGeneratedPassword = password || generateSecureStudentPassword();
      const passwordHash = await hashPassword(rawGeneratedPassword);

      const user = await prisma.user.create({
        data: {
          name: name.trim(),
          email: trimmedEmail,
          phoneNumber: userPhone,
          passwordHash,
          role: "REVIEWER",
          reviewerProfile: {
            create: {
              department: department?.trim() || "Computer Science & Engineering",
              designation: designation?.trim() || "External Reviewer",
              contactNumber: userPhone,
              areasOfExpertise: JSON.stringify(["Project Evaluation", "Software Engineering"]),
            },
          },
        },
        include: { reviewerProfile: true },
      });

      await Promise.all([
        prisma.registrationOtp.update({
          where: { id: otpRecord.id },
          data: { verifiedAt: new Date() },
        }),
        prisma.notification.create({
          data: {
            userId: user.id,
            type: "SYSTEM",
            title: "Welcome to Project Hub!",
            message: `Your Reviewer account is active. You will be notified when projects are assigned for evaluation.`,
            link: "/reviewer",
          },
        }),
      ]);
      invalidateTtlCache();

      return NextResponse.json({
        success: true,
        message: "Reviewer account created successfully! You can now sign in.",
        email: user.email,
        role: "REVIEWER",
        generatedPassword: rawGeneratedPassword,
      });
    }

    // 0b. Coordinator / Internship Coordinator Registration Flow
    if (isCoordinator || isInternshipCoordinator) {
      if (!name || !collegeEmail) {
        return NextResponse.json(
          { error: "Please provide your Name and College Email." },
          { status: 400 }
        );
      }

      const emailValidation = validateCollegeEmail(trimmedEmail);
      if (!emailValidation.isValid) {
        return NextResponse.json(
          { error: emailValidation.error || "Invalid coordinator email address." },
          { status: 400 }
        );
      }

      const existingEmail = await prisma.user.findUnique({
        where: { email: trimmedEmail },
      });
      if (existingEmail) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in instead." },
          { status: 409 }
        );
      }

      const rawGeneratedPassword = password || generateSecureStudentPassword();
      const passwordHash = await hashPassword(rawGeneratedPassword);
      const assignedRole = isInternshipCoordinator ? "INTERNSHIP_COORDINATOR" : "COORDINATOR";

      const user = await prisma.user.create({
        data: {
          name: name.trim(),
          email: trimmedEmail,
          phoneNumber: userPhone,
          passwordHash,
          role: assignedRole,
          teacherProfile: {
            create: {
              department: department?.trim() || "Computer Science & Engineering",
              designation:
                designation?.trim() ||
                (isInternshipCoordinator
                  ? "Internship Coordinator & Placement Officer"
                  : "Head of Department & Project Coordinator"),
              areasOfExpertise: JSON.stringify(
                isInternshipCoordinator
                  ? ["Industry Internships", "Offer Verification", "Internship Reviews"]
                  : ["Academic Administration", "Project Monitoring", "Quality Assurance"]
              ),
              maxProjects: 10,
            },
          },
        },
        include: {
          teacherProfile: true,
        },
      });

      await Promise.all([
        prisma.registrationOtp.update({
          where: { id: otpRecord.id },
          data: { verifiedAt: new Date() },
        }),
        prisma.notification.create({
          data: {
            userId: user.id,
            type: "SYSTEM",
            title: "Welcome to Project Hub!",
            message: isInternshipCoordinator
              ? "Your Internship Coordinator account is active. Manage 7th & 8th semester internship cohorts, offer letters, reviews, and reports."
              : "Your Academic Coordinator account is active. Manage students, mentors, reviews, and project progress.",
            link: isInternshipCoordinator ? "/internship-coordinator" : "/coordinator",
          },
        }),
      ]);
      invalidateTtlCache();

      return NextResponse.json({
        success: true,
        message: `${isInternshipCoordinator ? "Internship Coordinator" : "Coordinator"} account created successfully! You can now sign in.`,
        email: user.email,
        role: assignedRole,
        generatedPassword: rawGeneratedPassword,
      });
    }

    // 1. Mentor Registration Flow
    if (isMentor) {
      if (!name || !collegeEmail) {
        return NextResponse.json(
          { error: "Please provide your Name and College Email." },
          { status: 400 }
        );
      }

      const emailValidation = validateCollegeEmail(trimmedEmail);
      if (!emailValidation.isValid) {
        return NextResponse.json(
          { error: emailValidation.error || "Invalid faculty email address." },
          { status: 400 }
        );
      }

      const existingEmail = await prisma.user.findUnique({
        where: { email: trimmedEmail },
      });
      if (existingEmail) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in instead." },
          { status: 409 }
        );
      }

      const rawGeneratedPassword = password || generateSecureStudentPassword();
      const passwordHash = await hashPassword(rawGeneratedPassword);

      const user = await prisma.user.create({
        data: {
          name: name.trim(),
          email: trimmedEmail,
          phoneNumber: userPhone,
          passwordHash,
          role: "TEACHER",
          teacherProfile: {
            create: {
              department: department?.trim() || "Computer Science & Engineering",
              designation: designation?.trim() || "Assistant Professor",
              areasOfExpertise: JSON.stringify(["Project Mentorship", "Software Engineering", "AI/ML Systems"]),
              maxProjects: 5,
            },
          },
        },
        include: {
          teacherProfile: true,
        },
      });

      await Promise.all([
        prisma.registrationOtp.update({
          where: { id: otpRecord.id },
          data: { verifiedAt: new Date() },
        }),
        prisma.notification.create({
          data: {
            userId: user.id,
            type: "SYSTEM",
            title: "Welcome to Project Hub!",
            message: `Your Faculty Mentor account is ready. Review assigned student teams and manage project evaluations.`,
            link: "/mentor",
          },
        }),
      ]);
      invalidateTtlCache();

      return NextResponse.json({
        success: true,
        message: "Faculty Mentor account created successfully! You can now sign in.",
        email: user.email,
        role: "TEACHER",
        generatedPassword: rawGeneratedPassword,
      });
    }

    // 2. Student Registration Flow
    if (!name || !rollNumber || !semester || !collegeEmail || !userPhone) {
      return NextResponse.json(
        { error: "Please provide all required fields: Name, Roll Number/USN, Semester, Mobile Number, and College Email." },
        { status: 400 }
      );
    }

    const trimmedRoll = rollNumber.trim().toUpperCase();
    const parsedSemester = parseInt(semester, 10);

    if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
      return NextResponse.json(
        { error: "Semester must be a valid academic semester between 1 and 8." },
        { status: 400 }
      );
    }

    // Validate college email
    const emailValidation = validateCollegeEmail(trimmedEmail);
    if (!emailValidation.isValid) {
      return NextResponse.json(
        { error: emailValidation.error || "Invalid college email address." },
        { status: 400 }
      );
    }

    // Check for duplicates
    const existingEmail = await prisma.user.findUnique({
      where: { email: trimmedEmail },
    });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this college email already exists. Please log in instead." },
        { status: 409 }
      );
    }

    const existingRoll = await prisma.studentProfile.findUnique({
      where: { rollNumber: trimmedRoll },
    });
    if (existingRoll) {
      return NextResponse.json(
        { error: `The Roll Number / USN "${trimmedRoll}" is already registered. If this is an error, please contact Academic Affairs.` },
        { status: 409 }
      );
    }

    // 4. Use provided password or generate secure student temporary password and hash it
    const rawGeneratedPassword = password || generateSecureStudentPassword();
    const passwordHash = await hashPassword(rawGeneratedPassword);

    // 5. Create User & StudentProfile in database with mobile number
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: trimmedEmail,
        phoneNumber: userPhone,
        passwordHash,
        role: "STUDENT",
        studentProfile: {
          create: {
            rollNumber: trimmedRoll,
            semester: parsedSemester,
            department: department?.trim() || "Computer Science & Engineering",
            phoneNumber: userPhone,
            skills: JSON.stringify(["Python", "JavaScript", "React", "Git"]),
            bio: `Engineering student in Semester ${parsedSemester} eager to collaborate on high-impact projects.`,
          },
        },
      },
      include: {
        studentProfile: true,
      },
    });

    await Promise.all([
      prisma.registrationOtp.update({
        where: { id: otpRecord.id },
        data: { verifiedAt: new Date() },
      }),
      sendAcademicEmail({
        recipientId: user.id,
        toEmail: user.email,
        studentName: user.name,
        rollNumber: trimmedRoll,
        password: rawGeneratedPassword,
        subject: "Your NexusAcademic Project Portal Login Credentials",
        emailType: "REGISTRATION_CREDENTIALS",
      }),
      prisma.notification.create({
        data: {
          userId: user.id,
          type: "SYSTEM",
          title: "Welcome to NexusAcademic!",
          message: `Your account for Semester ${parsedSemester} is active. Complete your profile and start creating your project team.`,
          link: "/student/profile",
        },
      }),
    ]);
    invalidateTtlCache();

    return NextResponse.json({
      success: true,
      message: "Student account created successfully! Login credentials have been dispatched to your college email.",
      email: user.email,
      rollNumber: trimmedRoll,
      generatedPassword: rawGeneratedPassword, // Returned for convenient preview in demo / testing
    });
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to register student account. Please try again." },
      { status: 500 }
    );
  }
}
