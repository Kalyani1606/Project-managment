import nodemailer from "nodemailer";
import { prisma } from "./prisma";

export const PROJECT_HUB_SENDER_EMAIL = "Projecthub84@gmail.com";

export interface SendEmailOptions {
  recipientId?: string;
  toEmail: string;
  subject: string;
  studentName: string;
  rollNumber?: string;
  password?: string;
  otp?: string;
  roleLabel?: string;
  teamName?: string;
  joinCode?: string;
  inviterName?: string;
  semester?: number;
  projectTitle?: string;
  actionUrl?: string;
  rejectUrl?: string;
  baseUrl?: string;
  emailType:
    | "REGISTRATION_CREDENTIALS"
    | "REGISTRATION_OTP"
    | "TEAM_INVITATION"
    | "INVITATION_ACCEPTED"
    | "GUIDE_REQUEST_SUBMITTED";
}

function getSmtpTransporter() {
  const user = (process.env.SMTP_USER || PROJECT_HUB_SENDER_EMAIL).trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
  const service = process.env.SMTP_SERVICE || (!host && user.toLowerCase().endsWith("@gmail.com") ? "gmail" : undefined);

  if (!user || !pass) return null;

  if (service) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
  }

  if (!host) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function resolveEmailLink(pathOrUrl: string, baseUrl?: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const origin = (baseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001").replace(/\/$/, "");
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalizedPath}`;
}

export async function sendAcademicEmail(options: SendEmailOptions) {
  let htmlBody = "";
  let textBody = "";

  if (options.emailType === "REGISTRATION_OTP") {
    const roleLabel = options.roleLabel || "Portal User";
    textBody = `Dear ${options.studentName},

Your 6-digit OTP for first-time ${roleLabel} registration on Project Hub is: ${options.otp}

This verification code expires in 10 minutes. Do not share this code with anyone.

Project Hub Institutional Portal`;

    htmlBody = `
      <div style="font-family: 'Merriweather', Georgia, serif; max-width: 600px; margin: 0 auto; background-color: #FAF2EC; color: #111827; border-radius: 16px; overflow: hidden; border: 1px solid #EADBD0;">
        <div style="background: #0B2E26; padding: 24px; text-align: center;">
          <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800;">PROJECT HUB<span style="color: #FF5F38;">.</span></h1>
          <p style="margin: 6px 0 0 0; color: #EADBD0; font-size: 12px;">First-Time Registration OTP Verification</p>
        </div>
        <div style="padding: 28px; background: #ffffff;">
          <p style="font-size: 15px; margin-top: 0;">Hello <strong>${options.studentName}</strong>,</p>
          <p style="font-size: 13px; color: #475569; line-height: 1.6;">
            Please use the 6-digit One-Time Password (OTP) below to verify your email and mobile registration as a <strong>${roleLabel}</strong>:
          </p>
          <div style="margin: 24px 0; padding: 18px; text-align: center; background: #FAF2EC; border: 2px dashed #FF5F38; border-radius: 14px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #FF5F38; font-weight: 700;">Verification OTP</div>
            <div style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #0B2E26; margin-top: 6px;">${options.otp}</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 6px;">Valid for 10 minutes</div>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
            Dispatched by Project Hub (${process.env.SMTP_USER || PROJECT_HUB_SENDER_EMAIL}). If you did not initiate this registration, you can safely ignore this message.
          </p>
        </div>
      </div>
    `;
  } else if (options.emailType === "REGISTRATION_CREDENTIALS") {
    textBody = `Dear ${options.studentName},

Welcome to the Academic Project Management Platform (NexusAcademic).
Your student project registration has been approved.

Login Credentials:
------------------------------------------
Institutional Portal: https://nexus-academic.edu/login
College Email: ${options.toEmail}
USN / Roll Number: ${options.rollNumber}
Temporary Password: ${options.password}
------------------------------------------

Important:
1. Use your college email and the temporary password above to log in.
2. Complete your profile (GitHub, LinkedIn, Skills) to facilitate team formation.
3. You can change your password anytime in your settings.

Department of Academic Affairs & Engineering Projects
NexusAcademic Institutional Portal`;

    htmlBody = `
      <div style="font-family: 'Merriweather', Georgia, serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
        <div style="background: linear-gradient(135deg, #1e40af, #3b82f6); padding: 28px; text-align: center;">
          <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">NexusAcademic</h1>
          <p style="margin: 6px 0 0 0; color: #bfdbfe; font-size: 13px;">Institutional Academic Project Management Portal</p>
        </div>
        
        <div style="padding: 32px 28px;">
          <p style="font-size: 16px; margin-top: 0; color: #e2e8f0;">Dear <strong>${options.studentName}</strong>,</p>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            Your academic project account has been successfully provisioned. You can now form project teams, collaborate with peers, and submit semester projects.
          </p>
          
          <div style="background-color: #1e293b; border-left: 4px solid #3b82f6; padding: 20px; border-radius: 8px; margin: 24px 0;">
            <h3 style="margin: 0 0 14px 0; color: #60a5fa; font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Credentials</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr>
                <td style="color: #94a3b8; padding: 6px 0; width: 140px;">College Email:</td>
                <td style="color: #f1f5f9; font-weight: 600; font-family: 'Merriweather', Georgia, serif;">${options.toEmail}</td>
              </tr>
              <tr>
                <td style="color: #94a3b8; padding: 6px 0;">Roll Number / USN:</td>
                <td style="color: #f1f5f9; font-weight: 600;">${options.rollNumber}</td>
              </tr>
              <tr>
                <td style="color: #94a3b8; padding: 6px 0;">Temporary Password:</td>
                <td style="color: #38bdf8; font-weight: 700; font-size: 16px; font-family: 'Merriweather', Georgia, serif; background: #0f172a; padding: 4px 8px; border-radius: 4px; display: inline-block;">${options.password}</td>
              </tr>
            </table>
          </div>

          <p style="color: #94a3b8; font-size: 13px; line-height: 1.5;">
            🔒 <em>For security reasons, never share your credentials with anyone. Make sure to complete your profile with your GitHub and LinkedIn profiles to make team invitations seamless.</em>
          </p>
          
          <div style="text-align: center; margin-top: 32px;">
            <a href="/login" style="background: linear-gradient(135deg, #2563eb, #3b82f6); color: #ffffff; text-decoration: none; padding: 12px 30px; border-radius: 8px; font-weight: 600; font-size: 14px; display: inline-block; box-shadow: 0 4px 14px rgba(37,99,235,0.4);">
              Log In to Student Portal &rarr;
            </a>
          </div>
        </div>

        <div style="background-color: #0b0f19; padding: 16px; text-align: center; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b;">
          &copy; ${new Date().getFullYear()} NexusAcademic Engineering Portal. Office of Academic Affairs.
        </div>
      </div>
    `;
  } else if (options.emailType === "TEAM_INVITATION") {
    const acceptUrl = resolveEmailLink(options.actionUrl || "/student/team", options.baseUrl);
    const rejectUrl = options.rejectUrl ? resolveEmailLink(options.rejectUrl, options.baseUrl) : null;
    const codeLine = options.joinCode
      ? `\nYou can also enter Team Join Code: ${options.joinCode} inside the Student Portal.\n`
      : "";
    const codeBlock = options.joinCode
      ? `<div style="margin: 18px 0; padding: 14px; text-align: center; background: #1e293b; border: 1px dashed #60a5fa; border-radius: 8px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #93c5fd;">Team Join Code</div>
            <div style="font-size: 22px; font-weight: 800; letter-spacing: 3px; color: #ffffff; margin-top: 4px;">${options.joinCode}</div>
          </div>`
      : "";
    textBody = `Dear ${options.studentName},

${options.inviterName} has invited you to join their project team "${options.teamName}" for Semester ${options.semester}.
${codeLine}
Click the link below to open the Student Portal and Accept or Reject this invitation:
Accept: ${acceptUrl}
${rejectUrl ? `Reject: ${rejectUrl}\n` : ""}
Project Hub Institutional Portal`;

    htmlBody = `
      <div style="font-family: 'Merriweather', Georgia, serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b;">
        <div style="background: linear-gradient(135deg, #0B2E26, #14532d); padding: 24px; text-align: center;">
          <h2 style="margin: 0; color: #ffffff; font-size: 20px;">Project Team Invitation</h2>
        </div>
        <div style="padding: 28px;">
          <p style="color: #e2e8f0; font-size: 15px;">Hello <strong>${options.studentName}</strong>,</p>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            <strong>${options.inviterName}</strong> has invited you to join their project team <strong>"${options.teamName}"</strong> for <strong>Semester ${options.semester}</strong>.
          </p>
          ${codeBlock}
          <div style="text-align: center; margin: 28px 0;">
            <a href="${acceptUrl}" style="background: #10b981; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block; margin: 4px;">
              Accept Invitation &rarr;
            </a>
            ${
              rejectUrl
                ? `<a href="${rejectUrl}" style="background: #e11d48; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block; margin: 4px;">
              Reject Invitation
            </a>`
                : ""
            }
          </div>
          <p style="color: #64748b; font-size: 12px; text-align: center; margin: 0;">
            Clicking an option redirects you directly to the Student Portal to confirm your response.
          </p>
        </div>
      </div>
    `;
  } else if (options.emailType === "GUIDE_REQUEST_SUBMITTED") {
    const acceptUrl = resolveEmailLink(options.actionUrl || "/mentor?tab=requests", options.baseUrl);
    const rejectUrl = options.rejectUrl ? resolveEmailLink(options.rejectUrl, options.baseUrl) : null;
    const projectLabel = options.projectTitle || "Academic Project";

    textBody = `Dear ${options.studentName},

${options.inviterName} has invited you to be the Faculty Mentor for team "${options.teamName}" (Semester ${options.semester || 6}, Project: ${projectLabel}).

Each faculty mentor can guide up to 5 teams. Click below to open the Mentor Portal and Accept or Reject this supervision request:
Accept / Review: ${acceptUrl}
${rejectUrl ? `Reject: ${rejectUrl}\n` : ""}
Project Hub Institutional Portal`;

    htmlBody = `
      <div style="font-family: 'Merriweather', Georgia, serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b;">
        <div style="background: linear-gradient(135deg, #0B2E26, #FF5F38); padding: 24px; text-align: center;">
          <h2 style="margin: 0; color: #ffffff; font-size: 20px;">Faculty Mentor Supervision Invitation</h2>
        </div>
        <div style="padding: 28px;">
          <p style="color: #e2e8f0; font-size: 15px;">Dear <strong>${options.studentName}</strong>,</p>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            Student team leader <strong>${options.inviterName}</strong> has requested you to mentor team <strong>"${options.teamName}"</strong> for <strong>Semester ${options.semester || 6}</strong> (${projectLabel}).
          </p>
          <p style="color: #cbd5e1; font-size: 12px; background: #1e293b; padding: 10px 14px; border-radius: 8px;">
            Note: Faculty mentors can supervise up to <strong>5</strong> active teams.
          </p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${acceptUrl}" style="background: #10b981; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block; margin: 4px;">
              Open Mentor Portal &amp; Accept &rarr;
            </a>
            ${
              rejectUrl
                ? `<a href="${rejectUrl}" style="background: #e11d48; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block; margin: 4px;">
              Reject Request
            </a>`
                : ""
            }
          </div>
        </div>
      </div>
    `;
  }

  let deliveredVia: "SMTP" | "DEV_MAILBOX" = "DEV_MAILBOX";
  const transporter = getSmtpTransporter();
  const senderAddress = process.env.SMTP_USER || PROJECT_HUB_SENDER_EMAIL;
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `Project Hub <${senderAddress}>`,
        to: options.toEmail,
        subject: options.subject,
        text: textBody,
        html: htmlBody,
      });
      deliveredVia = "SMTP";
    } catch (smtpError) {
      console.error("SMTP dispatch failed, falling back to EmailLog:", smtpError);
    }
  }

  // Persist email to EmailLog table (visible in DevMailboxModal as audit/fallback)
  const log = await prisma.emailLog.create({
    data: {
      recipientId: options.recipientId,
      toEmail: options.toEmail,
      subject: options.subject,
      htmlBody,
      textBody,
    },
  });

  return Object.assign(log, { deliveredVia });
}
