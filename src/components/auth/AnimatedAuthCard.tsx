"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  IdCard,
  GraduationCap,
  Award,
  Briefcase,
  Phone,
  RefreshCw
} from "lucide-react";

function OtpDigitBoxes({
  value,
  onChange,
  autoFocus = false,
  ariaLabelPrefix,
}: {
  value: string;
  onChange: (next: string) => void;
  autoFocus?: boolean;
  ariaLabelPrefix: string;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");
  const isComplete = value.length === 6;

  const focusIndex = (idx: number) => {
    const target = inputRefs.current[Math.max(0, Math.min(5, idx))];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === idx ? "" : d)).join("");
      onChange(next);
      return;
    }

    // Handle multi-digit paste or fast typing
    if (clean.length > 1) {
      const merged = digits.slice();
      for (let k = 0; k < clean.length && idx + k < 6; k++) {
        merged[idx + k] = clean[k];
      }
      const nextVal = merged.join("").slice(0, 6);
      onChange(nextVal);
      focusIndex(Math.min(5, idx + clean.length));
      return;
    }

    const nextDigits = digits.slice();
    nextDigits[idx] = clean;
    onChange(nextDigits.join("").slice(0, 6));
    if (idx < 5) focusIndex(idx + 1);
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[idx]) {
        const next = digits.map((d, i) => (i === idx ? "" : d)).join("");
        onChange(next);
      } else if (idx > 0) {
        const next = digits.map((d, i) => (i === idx - 1 ? "" : d)).join("");
        onChange(next);
        focusIndex(idx - 1);
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && idx > 0) {
      focusIndex(idx - 1);
      e.preventDefault();
    } else if (e.key === "ArrowRight" && idx < 5) {
      focusIndex(idx + 1);
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusIndex(Math.min(5, pasted.length));
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus={autoFocus && idx === 0}
          aria-label={`${ariaLabelPrefix} digit ${idx + 1}`}
          placeholder="–"
          value={digit}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className={`h-11 sm:h-12 w-full rounded-xl border text-center text-lg sm:text-xl font-black transition-all focus:outline-none ${
            isComplete
              ? "border-emerald-400 bg-emerald-50/40 text-[#0B2E26] focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/20"
              : digit
                ? "border-[#FF5F38]/60 bg-white text-[#111827] focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/20"
                : "border-[#EADBD0] bg-[#FAF2EC]/70 text-[#111827] placeholder:text-slate-300 focus:bg-white focus:border-[#FF5F38] focus:ring-2 focus:ring-[#FF5F38]/20"
          }`}
        />
      ))}
    </div>
  );
}

type AuthRole = "STUDENT" | "MENTOR" | "COORDINATOR" | "INTERNSHIP_COORDINATOR" | "REVIEWER";

interface AnimatedAuthCardProps {
  initialTab?: "login" | "register";
  initialRole?: AuthRole;
  initialEmail?: string;
  initialPassword?: string;
  isModal?: boolean;
  onCloseModal?: () => void;
}

export function AnimatedAuthCard({
  initialTab = "login",
  initialRole,
  initialEmail,
  initialPassword,
  isModal = false,
  onCloseModal
}: AnimatedAuthCardProps) {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast, openDevMailbox } = useNotification();

  const [tab, setTab] = useState<"login" | "register" | "forgot">(initialTab);
  const [role, setRole] = useState<AuthRole>(
    initialRole || "STUDENT"
  );
  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [loginEmail, setLoginEmail] = useState(initialEmail || "");
  const [loginPassword, setLoginPassword] = useState(initialPassword || "");
  const [keepSignedIn, setKeepSignedIn] = useState(true);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regRoll, setRegRoll] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDept, setRegDept] = useState("Computer Science & Engineering");
  const [regDesignation, setRegDesignation] = useState("Assistant Professor");
  const [regPassword, setRegPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First-time Registration Dual-OTP Verification State (Mobile OTP + Email OTP)
  const [regOtpStep, setRegOtpStep] = useState(false);
  const [regMobileOtp, setRegMobileOtp] = useState("");
  const [regEmailOtp, setRegEmailOtp] = useState("");
  const [regOtpSessionId, setRegOtpSessionId] = useState<string | null>(null);
  const [regOtpMeta, setRegOtpMeta] = useState<{
    email: string;
    phoneNumber: string;
    emailChannel: string;
    smsChannel: string;
    devMobileOtpPreview?: string;
    devEmailOtpPreview?: string;
  } | null>(null);
  const [otpResendTimer, setOtpResendTimer] = useState(0);

  useEffect(() => {
    if (otpResendTimer <= 0) return;
    const timer = setTimeout(() => setOtpResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpResendTimer]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialRole) setRole(initialRole);
    if (initialEmail) setLoginEmail(initialEmail);
    if (initialPassword) setLoginPassword(initialPassword);
  }, [initialRole, initialEmail, initialPassword]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          selectedRole: role,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid credentials. Please try again.");

      const redirectParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const safeRedirect = redirectParam && redirectParam.startsWith("/") ? redirectParam : null;

      showToast(`Welcome back, ${data.user.name}!`, "success");
      login(data.user, data.sessionToken, safeRedirect);
      if (onCloseModal) onCloseModal();
      if (safeRedirect) {
        router.push(safeRedirect);
      } else if (data.user.role === "INTERNSHIP_COORDINATOR" || role === "INTERNSHIP_COORDINATOR") {
        router.push("/internship-coordinator");
      } else if (data.user.role === "COORDINATOR" || role === "COORDINATOR") {
        router.push("/coordinator");
      } else if (data.user.role === "REVIEWER" || role === "REVIEWER") {
        router.push("/reviewer");
      } else if (data.user.role === "TEACHER" || data.user.role === "HOD" || role === "MENTOR") {
        router.push("/mentor");
      } else {
        router.push("/student");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetRegOtpState = () => {
    setRegOtpStep(false);
    setRegMobileOtp("");
    setRegEmailOtp("");
    setRegOtpSessionId(null);
    setRegOtpMeta(null);
    setOtpResendTimer(0);
  };

  const buildRegisterPayload = () =>
    role === "STUDENT"
      ? {
          role: "STUDENT",
          name: regName.trim(),
          rollNumber: regRoll.trim(),
          semester: 6,
          department: "Computer Science & Engineering",
          collegeEmail: regEmail.trim(),
          mobileNumber: regPhone.trim(),
          phoneNumber: regPhone.trim(),
          password: regPassword || undefined,
        }
      : role === "MENTOR"
        ? {
            role: "MENTOR",
            name: regName.trim(),
            department: regDept || "Computer Science & Engineering",
            designation: regDesignation || "Assistant Professor",
            collegeEmail: regEmail.trim(),
            mobileNumber: regPhone.trim(),
            phoneNumber: regPhone.trim(),
            password: regPassword || undefined,
          }
        : role === "REVIEWER"
          ? {
              role: "REVIEWER",
              name: regName.trim(),
              department: regDept || "Computer Science & Engineering",
              designation: regDesignation || "External Reviewer",
              collegeEmail: regEmail.trim(),
              mobileNumber: regPhone.trim(),
              phoneNumber: regPhone.trim(),
              password: regPassword || undefined,
            }
          : role === "INTERNSHIP_COORDINATOR"
            ? {
                role: "INTERNSHIP_COORDINATOR",
                name: regName.trim(),
                department: regDept || "Computer Science & Engineering",
                designation: "Internship Coordinator & Industry Relations Lead",
                collegeEmail: regEmail.trim(),
                mobileNumber: regPhone.trim(),
                phoneNumber: regPhone.trim(),
                password: regPassword || undefined,
              }
            : {
                role: "COORDINATOR",
                name: regName.trim(),
                department: regDept || "Computer Science & Engineering",
                designation: "Head of Department & Project Coordinator",
                collegeEmail: regEmail.trim(),
                mobileNumber: regPhone.trim(),
                phoneNumber: regPhone.trim(),
                password: regPassword || undefined,
              };

  const handleSendRegistrationOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const payload = buildRegisterPayload();
      const res = await fetch("/api/auth/register/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send verification OTP.");

      setRegOtpSessionId(data.otpSessionId);
      setRegOtpMeta({
        email: data.email,
        phoneNumber: data.phoneNumber,
        emailChannel: data.emailChannel,
        smsChannel: data.smsChannel,
        devMobileOtpPreview: data.devMobileOtpPreview,
        devEmailOtpPreview: data.devEmailOtpPreview,
      });
      setRegMobileOtp("");
      setRegEmailOtp("");
      setRegOtpStep(true);
      setOtpResendTimer(25);
      showToast(`OTPs sent to ${data.phoneNumber} and ${data.email}!`, "success");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!regOtpStep) {
      await handleSendRegistrationOtp();
      return;
    }

    if (!/^\d{6}$/.test(regMobileOtp.trim())) {
      setError("Please enter the complete 6-digit Mobile Number OTP.");
      return;
    }

    if (!/^\d{6}$/.test(regEmailOtp.trim())) {
      setError("Please enter the complete 6-digit Email / Gmail OTP.");
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        ...buildRegisterPayload(),
        mobileOtp: regMobileOtp.trim(),
        emailOtp: regEmailOtp.trim(),
        otpSessionId: regOtpSessionId,
      };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "OTP verification or registration failed.");

      showToast("OTP verified & account created! Switching to sign in...", "success");
      if (data.generatedPassword && !regPassword) {
        setLoginPassword(data.generatedPassword);
      } else {
        setLoginPassword(regPassword);
      }
      setLoginEmail(regEmail.trim().toLowerCase());
      resetRegOtpState();
      setTab("login");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const isRegisterState = tab === "register";

  // Silky smooth cubic-bezier easing for perfect horizontal panel swap
  const transitionConfig = {
    duration: 0.65,
    ease: [0.65, 0, 0.35, 1],
  };

  return (
    <div className="w-full h-screen min-h-screen flex flex-col items-center justify-center bg-[#FAF2EC]">
      {/* Main Container Card (Edge-to-Edge Full Screen) */}
      <div className="relative w-full h-full min-h-screen bg-[#FAF2EC] overflow-hidden flex">

        {/* ========================================================================= */}
        {/* PANEL 1: CREAM/WHITE FORM CARD PANEL                                       */}
        {/* Horizontal Shift: Starts at left (0%), slides right (100% -> left: 50%)    */}
        {/* ========================================================================= */}
        {/* ========================================================================= */}
        {/* PANEL 1: CREAM/WHITE FORM CARD PANEL                                       */}
        {/* Horizontal Shift: Starts at left (0%), slides right (100% -> left: 50%)    */}
        {/* ========================================================================= */}
        <motion.div
          initial={false}
          animate={{
            x: isRegisterState ? "100%" : "0%",
          }}
          transition={transitionConfig}
          className="absolute top-0 left-0 w-full md:w-1/2 h-full px-6 sm:px-10 lg:px-12 xl:px-16 py-7 sm:py-10 flex flex-col justify-between bg-[#FAF2EC] z-10 overflow-y-auto"
        >
          {/* Inner Responsive Max-Width Container */}
          <div className="w-full max-w-[620px] mx-auto h-full flex flex-col justify-between">
            {/* Top Form Brand Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0A1628] flex items-center justify-center text-[#FF5F38] shadow-sm">
                  <GraduationCap className="w-5 h-5 text-[#FF5F38]" />
                </div>
                <span className="font-extrabold tracking-tight text-base sm:text-lg text-[#111827]">
                  PROJECT HUB<span className="text-[#FF5F38] text-xl font-black">.</span>
                </span>
              </div>

              {isModal && onCloseModal && (
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="md:hidden text-slate-600 hover:text-[#111827] text-sm font-semibold px-3.5 py-2 rounded-full hover:bg-[#EADBD0]/60 transition flex items-center gap-1 cursor-pointer"
                >
                  ✕ Close
                </button>
              )}
            </div>

            {/* Dynamic Form Content Transition (Sign in <-> Create account) */}
            <div className="my-auto py-4">
              <AnimatePresence mode="wait">
                {isRegisterState ? (
                  /* ==================== CREATE ACCOUNT FORM ==================== */
                  <motion.div
                    key="register-form"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3.5"
                  >
                    <div className="mb-3">
                      <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight mb-1.5">
                        Create account
                      </h2>
                      <p className="text-sm sm:text-base text-slate-600 font-medium">
                        {role === "STUDENT"
                          ? "Register your student details to get started."
                          : role === "MENTOR"
                            ? "Register your faculty mentor details to get started."
                            : role === "REVIEWER"
                              ? "Register your reviewer details to evaluate final-year projects."
                              : role === "INTERNSHIP_COORDINATOR"
                                ? "Register your internship coordinator details to manage 7th & 8th sem internships."
                                : "Register your coordinator details to get started."}
                      </p>
                    </div>

                    {/* Role Selector Tabs */}
                    <div className="flex flex-wrap gap-1 p-1.5 bg-[#EADBD0]/60 rounded-2xl mb-4 border border-[#EADBD0]">
                      <button
                        type="button"
                        onClick={() => { setRole("STUDENT"); setError(null); resetRegOtpState(); }}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${role === "STUDENT"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <GraduationCap className={`w-3.5 h-3.5 shrink-0 ${role === "STUDENT" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Student</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("MENTOR"); setError(null); resetRegOtpState(); }}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${role === "MENTOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Award className={`w-3.5 h-3.5 shrink-0 ${role === "MENTOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Mentor</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("REVIEWER"); setError(null); resetRegOtpState(); }}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${role === "REVIEWER"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Briefcase className={`w-3.5 h-3.5 shrink-0 ${role === "REVIEWER" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Reviewer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("COORDINATOR"); setError(null); resetRegOtpState(); }}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${role === "COORDINATOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${role === "COORDINATOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Coordinator</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("INTERNSHIP_COORDINATOR"); setError(null); resetRegOtpState(); }}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer ${role === "INTERNSHIP_COORDINATOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Briefcase className={`w-3.5 h-3.5 shrink-0 ${role === "INTERNSHIP_COORDINATOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Intern Coord.</span>
                      </button>
                    </div>

                    {error && (
                      <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-sm font-semibold text-red-600 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                      {!regOtpStep ? (
                        <>
                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                              Full name
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                required
                                placeholder={
                                  role === "STUDENT"
                                    ? "Alex Morgan"
                                    : role === "MENTOR"
                                      ? "Dr. Aris Thorne"
                                      : "Dr. Marcus Sterling"
                                }
                                value={regName}
                                onChange={(e) => setRegName(e.target.value)}
                                className="w-full px-4 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm sm:text-base placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                              />
                              <User className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                                Gmail / Email address <span className="text-[#FF5F38]">*</span>
                              </label>
                              <div className="relative">
                                <input
                                  type="email"
                                  required
                                  placeholder="yourname@gmail.com"
                                  value={regEmail}
                                  onChange={(e) => setRegEmail(e.target.value)}
                                  className="w-full px-4 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm pr-10"
                                />
                                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                                Mobile Number <span className="text-[#FF5F38]">*</span>
                              </label>
                              <div className="relative">
                                <input
                                  type="tel"
                                  required
                                  placeholder="+91 98765 43210"
                                  value={regPhone}
                                  onChange={(e) => setRegPhone(e.target.value)}
                                  className="w-full px-4 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm pr-10"
                                />
                                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>
                          </div>

                          {role === "STUDENT" ? (
                            <div>
                              <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                                USN / Roll Number
                              </label>
                              <div className="relative">
                                <input
                                  type="text"
                                  required
                                  placeholder="1MS21CS045"
                                  value={regRoll}
                                  onChange={(e) => setRegRoll(e.target.value.toUpperCase())}
                                  className="w-full px-4 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm sm:text-base uppercase placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                                />
                                <IdCard className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                                  Department
                                </label>
                                <input
                                  type="text"
                                  required
                                  placeholder="Computer Science"
                                  value={regDept}
                                  onChange={(e) => setRegDept(e.target.value)}
                                  className="w-full px-3.5 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                                  Designation
                                </label>
                                <select
                                  value={regDesignation}
                                  onChange={(e) => setRegDesignation(e.target.value)}
                                  className="w-full px-3.5 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm cursor-pointer"
                                >
                                  <option value="Professor">Professor</option>
                                  <option value="Associate Professor">Associate Professor</option>
                                  <option value="Assistant Professor">Assistant Professor</option>
                                  <option value="Head of Dept (HOD)">Head of Dept (HOD)</option>
                                </select>
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                              Password
                            </label>
                            <div className="relative">
                              <input
                                type={showPassword ? "text" : "password"}
                                required
                                placeholder="Use 8 characters or more."
                                value={regPassword}
                                onChange={(e) => setRegPassword(e.target.value)}
                                className="w-full px-4 py-3 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm sm:text-base placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#FF5F38] p-1 transition-colors"
                              >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                              </button>
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 mt-2 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold rounded-2xl text-sm sm:text-base shadow-md hover:shadow-lg shadow-[#FF5F38]/25 transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                          >
                            <span>
                              {isLoading ? "Sending OTP to Gmail & Mobile..." : "Send Verification OTP"}
                            </span>
                            {!isLoading && <ArrowRight className="w-5 h-5 text-white" />}
                          </button>
                        </>
                      ) : (
                        <div className="bg-white border border-[#EADBD0] rounded-3xl p-5 sm:p-6 space-y-5 shadow-sm">
                          {/* Clean Verification Header */}
                          <div className="flex items-start justify-between gap-3 border-b border-[#EADBD0] pb-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-[#FF5F38]/10 border border-[#FF5F38]/20 text-[#FF5F38] flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-5 h-5" />
                              </div>
                              <div>
                                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#FF5F38]">
                                  First-Time Verification
                                </span>
                                <h3 className="text-lg font-black text-[#111827] leading-tight">
                                  Enter Your OTP Codes
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Verify both your mobile number and Gmail / email to activate your account.
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                resetRegOtpState();
                                setError(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF2EC] hover:bg-[#FF5F38] text-[#111827] hover:text-white text-xs font-bold border border-[#EADBD0] transition shrink-0 cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </div>

                          {/* 1. MOBILE NUMBER OTP CARD */}
                          <div className="p-4 rounded-2xl bg-[#FAF2EC]/65 border border-[#EADBD0] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-xl bg-white border border-[#EADBD0] text-[#FF5F38] flex items-center justify-center shrink-0 shadow-2xs">
                                  <Phone className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-black text-[#111827] flex items-center gap-1.5">
                                    <span>Mobile Number OTP</span>
                                    {regMobileOtp.length === 6 && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                                    {regOtpMeta?.phoneNumber}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {regOtpMeta?.smsChannel !== "DEV_SMS" ? (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    ✓ SMS Sent
                                  </span>
                                ) : regOtpMeta?.devMobileOtpPreview ? (
                                  <button
                                    type="button"
                                    onClick={() => setRegMobileOtp(regOtpMeta.devMobileOtpPreview || "")}
                                    title="Click to autofill demo SMS OTP"
                                    className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white hover:bg-[#FF5F38] text-[#111827] hover:text-white border border-[#EADBD0] transition cursor-pointer"
                                  >
                                    Demo SMS: {regOtpMeta.devMobileOtpPreview}
                                  </button>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white text-slate-600 border border-[#EADBD0]">
                                    SMS Dispatched
                                  </span>
                                )}
                              </div>
                            </div>

                            <OtpDigitBoxes
                              value={regMobileOtp}
                              onChange={setRegMobileOtp}
                              autoFocus
                              ariaLabelPrefix="Mobile OTP"
                            />
                          </div>

                          {/* 2. EMAIL / GMAIL OTP CARD */}
                          <div className="p-4 rounded-2xl bg-[#FAF2EC]/65 border border-[#EADBD0] space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-xl bg-white border border-[#EADBD0] text-[#0B2E26] flex items-center justify-center shrink-0 shadow-2xs">
                                  <Mail className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-black text-[#111827] flex items-center gap-1.5">
                                    <span>Email / Gmail OTP</span>
                                    {regEmailOtp.length === 6 && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                                    {regOtpMeta?.email}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {regOtpMeta?.emailChannel === "SMTP" ? (
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    ✓ Sent via Projecthub84@gmail.com
                                  </span>
                                ) : (
                                  <>
                                    {regOtpMeta?.devEmailOtpPreview && (
                                      <button
                                        type="button"
                                        onClick={() => setRegEmailOtp(regOtpMeta.devEmailOtpPreview || "")}
                                        title="Click to autofill demo Email OTP"
                                        className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white hover:bg-[#FF5F38] text-[#111827] hover:text-white border border-[#EADBD0] transition cursor-pointer"
                                      >
                                        Demo Mail: {regOtpMeta.devEmailOtpPreview}
                                      </button>
                                    )}
                                    {openDevMailbox && (
                                      <button
                                        type="button"
                                        onClick={openDevMailbox}
                                        className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white hover:bg-[#0B2E26] text-[#0B2E26] hover:text-white border border-[#EADBD0] transition cursor-pointer"
                                      >
                                        Inbox
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            <OtpDigitBoxes
                              value={regEmailOtp}
                              onChange={setRegEmailOtp}
                              ariaLabelPrefix="Email OTP"
                            />
                          </div>

                          {/* Expiry & Resend Row */}
                          <div className="flex items-center justify-between text-xs px-1">
                            <span className="text-slate-500 font-medium">
                              Codes expire in 10 minutes
                            </span>
                            <button
                              type="button"
                              disabled={otpResendTimer > 0 || isLoading}
                              onClick={() => handleSendRegistrationOtp()}
                              className="inline-flex items-center gap-1.5 font-bold text-[#FF5F38] hover:text-[#E54D26] disabled:text-slate-400 cursor-pointer transition"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                              <span>
                                {otpResendTimer > 0 ? `Resend in ${otpResendTimer}s` : "Resend Both OTPs"}
                              </span>
                            </button>
                          </div>

                          {/* Final Verify & Create Account CTA */}
                          <button
                            type="submit"
                            disabled={
                              isLoading ||
                              regMobileOtp.trim().length !== 6 ||
                              regEmailOtp.trim().length !== 6
                            }
                            className="w-full py-4 bg-[#0B2E26] hover:bg-[#FF5F38] text-white font-bold rounded-2xl text-sm sm:text-base shadow-md transition duration-200 flex items-center justify-center gap-2 disabled:opacity-45 disabled:hover:bg-[#0B2E26] cursor-pointer"
                          >
                            <span>
                              {isLoading ? "Verifying OTPs..." : "Verify & Create Account"}
                            </span>
                            {!isLoading && <ShieldCheck className="w-5 h-5 text-white" />}
                          </button>
                        </div>
                      )}
                    </form>
                  </motion.div>
                ) : (
                  /* ==================== SIGN IN FORM ==================== */
                  <motion.div
                    key="login-form"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-5"
                  >
                    <div className="mb-4">
                      <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#111827] tracking-tight mb-2 leading-tight">
                        Sign in
                      </h2>
                      <p className="text-sm sm:text-base text-slate-600 font-medium">
                        {role === "STUDENT"
                          ? "Enter your student email & password to log in."
                          : role === "MENTOR"
                            ? "Enter your faculty mentor email & password to log in."
                            : role === "REVIEWER"
                              ? "Enter your reviewer email & password to log in."
                              : role === "INTERNSHIP_COORDINATOR"
                                ? "Enter your internship coordinator email & password to log in."
                                : "Enter your coordinator email & password to log in."}
                      </p>
                    </div>

                    {/* Role Selector Tabs */}
                    <div className="flex flex-wrap gap-1 p-1.5 bg-[#EADBD0]/60 rounded-2xl mb-4 border border-[#EADBD0]">
                      <button
                        type="button"
                        onClick={() => { setRole("STUDENT"); setError(null); }}
                        className={`flex-1 min-w-[90px] py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${role === "STUDENT"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <GraduationCap className={`w-3.5 h-3.5 ${role === "STUDENT" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Student</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("MENTOR"); setError(null); }}
                        className={`flex-1 min-w-[90px] py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${role === "MENTOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Award className={`w-3.5 h-3.5 ${role === "MENTOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Mentor</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("REVIEWER"); setError(null); }}
                        className={`flex-1 min-w-[90px] py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${role === "REVIEWER"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Briefcase className={`w-3.5 h-3.5 ${role === "REVIEWER" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Reviewer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("COORDINATOR"); setError(null); }}
                        className={`flex-1 min-w-[96px] py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${role === "COORDINATOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <ShieldCheck className={`w-3.5 h-3.5 ${role === "COORDINATOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Coordinator</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setRole("INTERNSHIP_COORDINATOR"); setError(null); }}
                        className={`flex-1 min-w-[115px] py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${role === "INTERNSHIP_COORDINATOR"
                            ? "bg-white text-[#111827] shadow-sm border border-black/5"
                            : "text-slate-600 hover:text-[#111827]"
                          }`}
                      >
                        <Briefcase className={`w-3.5 h-3.5 ${role === "INTERNSHIP_COORDINATOR" ? "text-[#FF5F38]" : "text-slate-400"}`} />
                        <span>Intern Coord.</span>
                      </button>
                    </div>

                    {/* Quick Demo Credentials Autofill */}
                    <div className="bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl p-3.5 sm:p-4 mb-4 text-sm">
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <span className="text-[#FF5F38]">⚡</span> Demo Account Fill:
                        </span>
                        <span className="text-xs bg-[#0A1628] text-white px-2.5 py-1 rounded-md font-mono font-semibold">
                          Password123
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {role === "STUDENT" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("24btice186@gcu.edu.in");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              🎓 Kalyani (InnovateX)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("priya.patel@engg.college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              🎓 Priya Patel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("aman.verma@engg.college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              🎓 Aman Verma
                            </button>
                          </>
                        )}
                        {role === "MENTOR" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("kalyanivilas990@gcu.edu.in");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              👨‍🏫 Prof. Kalyani (Lead Guide)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("dr.aris@engg.college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              👨‍🏫 Dr. Aris Thorne (AI Lab)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("prof.sunita@engg.college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              👨‍🏫 Prof. Sunita Menon
                            </button>
                          </>
                        )}
                        {role === "REVIEWER" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("455btit@gcu.edu.in");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              📋 kal (Reviewer)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("reviewer@college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              📋 Dr. Nalini Patil
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginEmail("robert.langford@review.college.edu");
                                setLoginPassword("Password123");
                              }}
                              className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                            >
                              📋 Prof. Robert Langford
                            </button>
                          </>
                        )}
                        {role === "COORDINATOR" && (
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmail("coordinator@college.edu");
                              setLoginPassword("Password123");
                            }}
                            className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                          >
                            🏛️ Dr. Marcus Sterling (Coordinator & HOD)
                          </button>
                        )}
                        {role === "INTERNSHIP_COORDINATOR" && (
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmail("internship.coordinator@college.edu");
                              setLoginPassword("Password123");
                            }}
                            className="text-xs sm:text-[13px] px-3 py-1.5 rounded-lg bg-white hover:bg-[#FF5F38] hover:text-white border border-[#EADBD0] text-slate-700 font-semibold transition cursor-pointer"
                          >
                            💼 Dr. Ananya Sharma (Internship Coordinator)
                          </button>
                        )}
                      </div>
                    </div>

                    {error && (
                      <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-sm font-semibold text-red-600 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form onSubmit={handleLoginSubmit} className="space-y-5">
                      <div>
                        <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                          {role === "STUDENT"
                            ? "Student email address"
                            : role === "MENTOR"
                              ? "Faculty email address"
                              : role === "REVIEWER"
                                ? "Reviewer email address"
                                : role === "INTERNSHIP_COORDINATOR"
                                  ? "Internship coordinator email address"
                                  : "Coordinator email address"}
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            required
                            placeholder={
                              role === "STUDENT"
                                ? "student@college.edu"
                                : role === "MENTOR"
                                  ? "dr.aris@engg.college.edu"
                                  : "coordinator@college.edu"
                            }
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="w-full px-5 py-3.5 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm sm:text-base placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                          />
                          <User className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-[#111827] mb-1.5">
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            placeholder="Enter password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            className="w-full px-5 py-3.5 bg-white border border-[#EADBD0] rounded-2xl text-[#111827] text-sm sm:text-base placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F38] focus:ring-1 focus:ring-[#FF5F38] transition shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#FF5F38] p-1 transition-colors"
                          >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={keepSignedIn}
                            onChange={(e) => setKeepSignedIn(e.target.checked)}
                            className="w-4.5 h-4.5 rounded border-[#EADBD0] accent-[#FF5F38] text-[#FF5F38] focus:ring-[#FF5F38] cursor-pointer"
                          />
                          <span className="text-sm font-medium text-slate-600">Keep me signed in</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setTab("forgot")}
                          className="text-sm font-bold text-[#FF5F38] hover:text-[#E54D26] underline underline-offset-2 transition"
                        >
                          Forgot password?
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-4 mt-3 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold rounded-2xl text-sm sm:text-base shadow-md hover:shadow-lg shadow-[#FF5F38]/25 transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <span>
                          {isLoading
                            ? "Signing in..."
                            : role === "STUDENT"
                              ? "Sign in as Student"
                              : role === "MENTOR"
                                ? "Sign in as Mentor"
                                : role === "REVIEWER"
                                  ? "Sign in as Reviewer"
                                  : role === "INTERNSHIP_COORDINATOR"
                                    ? "Sign in as Internship Coordinator"
                                    : "Sign in as Coordinator"}
                        </span>
                        {!isLoading && <ArrowRight className="w-5 h-5 text-white" />}
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Switcher Footer */}
            <div className="pt-5 border-t border-[#EADBD0] text-sm text-slate-600 font-medium flex items-center justify-center gap-2">
              {isRegisterState ? (
                <>
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    onClick={() => { setError(null); resetRegOtpState(); setTab("login"); }}
                    className="font-bold text-[#FF5F38] hover:text-[#E54D26] underline underline-offset-2 transition cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  <span>New to Project Hub?</span>
                  <button
                    type="button"
                    onClick={() => { setError(null); resetRegOtpState(); setTab("register"); }}
                    className="font-bold text-[#FF5F38] hover:text-[#E54D26] underline underline-offset-2 transition cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>

        {/* ========================================================================= */}
        {/* PANEL 2: DARK NAVY HERO BLADE PANEL WITH ORANGE CIRCULAR ARTWORK         */}
        {/* Horizontal Shift: Starts at right (0%), slides left (-100% -> left: 0)     */}
        {/* ========================================================================= */}
        <motion.div
          initial={false}
          animate={{
            x: isRegisterState ? "-100%" : "0%",
          }}
          transition={transitionConfig}
          style={{
            clipPath: isRegisterState
              ? "polygon(0% 0%, 100% 0%, 92% 100%, 0% 100%)"
              : "polygon(8% 0%, 100% 0%, 100% 100%, 0% 100%)",
          }}
          className="hidden md:flex absolute top-0 left-1/2 w-1/2 h-full z-20 overflow-hidden bg-[#0A1628] p-10 md:p-12 lg:p-16 flex-col justify-between shadow-2xl border-l border-slate-800/80"
        >
          {/* Top-Right Decorative Reddish-Orange Blob Circle */}
          <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#BA3C1B] via-[#8C2910] to-[#5C1605] opacity-90 pointer-events-none blur-[1px]" />

          {/* Bottom-Right Concentric Orange Circles */}
          <div className="absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-gradient-to-tl from-[#FF5F38] via-[#E04B24] to-[#7D210A] opacity-95 pointer-events-none shadow-2xl" />
          <div className="absolute -bottom-24 -right-24 w-[380px] h-[380px] rounded-full bg-gradient-to-tl from-[#FF6B47] via-[#E84E27] to-[#A83214] opacity-90 pointer-events-none" />

          {/* Curvilinear Wavy Orange Vector Lines */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 600 800"
            preserveAspectRatio="none"
          >
            {/* Primary Bright Orange Wavy Line */}
            <path
              d="M -50,230 C 120,220 280,410 650,290"
              fill="none"
              stroke="#FF5F38"
              strokeWidth="2.5"
            />
            {/* Secondary Dashed Orange Line */}
            <path
              d="M -30,480 C 220,320 380,560 680,360"
              fill="none"
              stroke="#FF5F38"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              opacity="0.6"
            />
          </svg>

          {/* Brand Tag Header */}
          <div className="relative z-20 flex items-center justify-between">
            <span className="text-sm font-black tracking-[0.25em] text-white uppercase flex items-center gap-1">
              PROJECT HUB<span className="text-[#FF5F38] text-base font-black">.</span>
            </span>
            {isModal && onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                className="text-slate-800 hover:text-black bg-white hover:bg-slate-100 text-sm font-bold px-5 py-2.5 rounded-full shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                ✕ Close
              </button>
            )}
          </div>

          {/* Hero Content Cross-fade with Horizontal Motion */}
          <div className="relative z-20 my-auto py-12">
            <AnimatePresence mode="wait">
              {isRegisterState ? (
                <motion.div
                  key="register-hero-text"
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -25 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-4"
                >
                  <h3 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-white font-normal leading-[1.1] tracking-tight">
                    Start the <br />
                    <span className="italic font-light text-[#FF5F38]">first page.</span>
                  </h3>
                  <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-md font-normal">
                    One account for every board, every draft and every device you own.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="login-hero-text"
                  initial={{ opacity: 0, x: -25 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 25 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-4"
                >
                  <h3 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-white font-normal leading-[1.1] tracking-tight">
                    Welcome <br />
                    <span className="italic font-light text-[#FF5F38]">back.</span>
                  </h3>
                  <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-md font-normal">
                    Your boards, your drafts and your people are exactly where you left them.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Security Badge */}
          <div className="relative z-20 pt-4 flex items-center gap-2.5 text-sm text-slate-300 font-medium">
            <ShieldCheck className="w-5 h-5 text-[#FF5F38]" />
            <span>Encrypted Institutional Academic Portal</span>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
