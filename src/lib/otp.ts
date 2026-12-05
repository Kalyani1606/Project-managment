import crypto from "crypto";

const OTP_SECRET =
  process.env.OTP_SECRET ||
  process.env.JWT_SECRET ||
  "nexus-academic-super-secure-key-2026-phase-1";

export function normalizePhoneNumber(phone: string): {
  isValid: boolean;
  normalized: string;
  digitsOnly: string;
  error?: string;
} {
  if (!phone || typeof phone !== "string") {
    return {
      isValid: false,
      normalized: "",
      digitsOnly: "",
      error: "Mobile number is required for OTP verification.",
    };
  }

  const trimmed = phone.trim();
  const digitsOnly = trimmed.replace(/\D/g, "");

  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return {
      isValid: false,
      normalized: "",
      digitsOnly,
      error: "Please enter a valid 10-to-15 digit mobile number (e.g. +91 98765 43210).",
    };
  }

  // Default 10-digit numbers to +91 format if no country prefix was given
  const normalized = trimmed.startsWith("+")
    ? `+${digitsOnly}`
    : digitsOnly.length === 10
      ? `+91${digitsOnly}`
      : `+${digitsOnly}`;

  return { isValid: true, normalized, digitsOnly };
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(otp: string, email: string, phoneNormalized: string): string {
  return crypto
    .createHmac("sha256", OTP_SECRET)
    .update(`${otp.trim()}|${email.trim().toLowerCase()}|${phoneNormalized}`)
    .digest("hex");
}

export function verifyOtpHash(
  otp: string,
  email: string,
  phoneNormalized: string,
  expectedHash: string
): boolean {
  const actual = hashOtpCode(otp, email, phoneNormalized);
  const aBuf = Buffer.from(actual, "hex");
  const bBuf = Buffer.from(expectedHash, "hex");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export async function sendSmsOtp({
  toPhone,
  otp,
  name,
  roleLabel,
}: {
  toPhone: string;
  otp: string;
  name: string;
  roleLabel: string;
}): Promise<{ channel: "TWILIO" | "FAST2SMS" | "WEBHOOK" | "DEV_SMS" }> {
  const smsBody = `Project Hub: Hi ${name}, your ${roleLabel} registration OTP is ${otp}. Valid for 10 minutes.`;

  // 1. Twilio REST API
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const params = new URLSearchParams({
        To: toPhone,
        From: twilioFrom,
        Body: smsBody,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );
      if (res.ok) {
        return { channel: "TWILIO" };
      }
      console.error("Twilio SMS dispatch failed:", await res.text());
    } catch (err) {
      console.error("Twilio SMS error:", err);
    }
  }

  // 2. Fast2SMS API (popular for Indian +91 numbers)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY;
  if (fast2SmsKey) {
    try {
      const localNumber = toPhone.replace(/^\+91/, "").replace(/\D/g, "").slice(-10);
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: fast2SmsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "q",
          message: smsBody,
          language: "english",
          flash: 0,
          numbers: localNumber,
        }),
      });
      if (res.ok) {
        return { channel: "FAST2SMS" };
      }
      console.error("Fast2SMS dispatch failed:", await res.text());
    } catch (err) {
      console.error("Fast2SMS error:", err);
    }
  }

  // 3. Generic configurable SMS Webhook
  const smsWebhookUrl = process.env.SMS_WEBHOOK_URL;
  if (smsWebhookUrl) {
    try {
      const res = await fetch(smsWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: toPhone, message: smsBody, otp, name, role: roleLabel }),
      });
      if (res.ok) {
        return { channel: "WEBHOOK" };
      }
    } catch (err) {
      console.error("SMS webhook error:", err);
    }
  }

  // 4. Local Dev Fallback (logged cleanly when SMS gateway keys are not set)
  console.info(`[DEV SMS OTP] To ${toPhone} (${roleLabel}): ${otp}`);
  return { channel: "DEV_SMS" };
}
