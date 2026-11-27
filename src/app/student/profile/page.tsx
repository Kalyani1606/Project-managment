"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import { useApp } from "@/context/AppContext";
import {
  User,
  Mail,
  Hash,
  GraduationCap,
  Building2,
  Github,
  Linkedin,
  Phone,
  Pencil,
  Save,
  Check,
  X,
  ExternalLink,
  Plus,
  Sparkles,
  Camera,
  Calendar,
  BookOpen,
  ShieldCheck
} from "lucide-react";

export default function StudentProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useNotification();
  const { data, updateStudentProfile } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [semester, setSemester] = useState(6);
  const [department, setDepartment] = useState("Computer Science & Engineering");
  const [academicYear, setAcademicYear] = useState("2025 - 2026");
  const [bio, setBio] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);

  // Populate data on load
  useEffect(() => {
    const studentData = data?.studentProfile;
    const authProfile = user?.studentProfile;

    setName(user?.name || studentData?.fullName || "Kalyani");
    setEmail(user?.email || studentData?.email || "24btce186@gcu.edu.in");
    setPhone(user?.phoneNumber || studentData?.phone || "+91 98765 43210");
    setRollNumber(authProfile?.rollNumber || studentData?.registerNo || "24BTCE186");
    setSemester(authProfile?.semester || (typeof studentData?.semester === 'number' ? studentData.semester : 6));
    setDepartment(authProfile?.department || studentData?.department || "Computer Science & Engineering");
    setAcademicYear(studentData?.academicYear || "2025 - 2026");
    setBio(authProfile?.bio || studentData?.bio || "Final year engineering student focusing on distributed architectures, secure verifiable computation, and intelligent cloud systems.");
    setGithub(authProfile?.github || "https://github.com/kalyani-capstone");
    setLinkedin(authProfile?.linkedin || "https://linkedin.com/in/kalyani-engineering");

    const initialSkills = Array.isArray(authProfile?.skills)
      ? authProfile.skills
      : (typeof authProfile?.skills === 'string' ? JSON.parse(authProfile.skills || '[]') : ["React", "Next.js", "Python", "PostgreSQL", "Docker", "Tailwind CSS"]);
    setSkills(initialSkills.length > 0 ? initialSkills : ["React", "Next.js", "Python", "PostgreSQL", "Docker", "Tailwind CSS"]);

    setProfileImage(authProfile?.profilePicture || studentData?.photo || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80");
  }, [user, data?.studentProfile]);

  const handleAddSkill = (skillToAdd?: string) => {
    const val = (skillToAdd || newSkillInput).trim();
    if (val && !skills.includes(val)) {
      setSkills([...skills, val]);
      setNewSkillInput("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);

    try {
      // 1. Update backend DB if authenticated
      if (user) {
        await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            semester,
            department,
            bio,
            github,
            linkedin,
            skills,
            phone,
            profilePicture: profileImage || undefined,
          }),
        });
        await refreshUser();
      }

      // 2. Synchronize to AppContext & localStorage
      if (updateStudentProfile) {
        updateStudentProfile({
          fullName: name,
          email,
          phone,
          department,
          semester: `${semester}th Semester`,
          academicYear,
          photo: profileImage || undefined,
          bio
        });
      }

      showToast("Student profile updated successfully!", "success");
      setIsEditing(false);
    } catch (err) {
      showToast("Error updating profile. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const popularSkills = [
    "Python", "React", "Next.js", "Node.js", "TypeScript", "PostgreSQL", 
    "Docker", "PyTorch", "TensorFlow", "FastAPI", "Cybersecurity", "Cloud Computing"
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-fadeIn font-sans text-[#111827]">
      
      {/* ========================================================================= */}
      {/* 1. CENTERED PROFILE HEADER CARD                                           */}
      {/* ========================================================================= */}
      <div className="bg-white border border-[#EADBD0] rounded-3xl p-8 sm:p-10 shadow-sm relative text-center overflow-hidden">
        {/* Subtle Warm Cream / Peach Gradient Accent */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[#FFDAC5]/50 to-transparent pointer-events-none" />

        {/* Top-Right Edit Profile Button */}
        <div className="absolute top-6 right-6 z-20">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-[#0B2E26] font-bold text-xs sm:text-sm rounded-xl border border-[#EADBD0] shadow-sm hover:shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[#FF5F38]" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveProfile()}
                disabled={saving}
                className="px-4 py-1.5 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save</span>
              </button>
            </div>
          )}
        </div>

        {/* Center Photo */}
        <div className="relative mx-auto w-32 h-32 sm:w-36 sm:h-36 z-10 mt-2">
          <div className="w-full h-full rounded-full border-4 border-white shadow-xl overflow-hidden ring-4 ring-[#FF5F38]/20 bg-slate-100 mx-auto">
            <img
              src={profileImage || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80"}
              alt={name}
              className="w-full h-full object-cover object-top"
            />
          </div>

          {/* Change Photo Overlay if Editing */}
          {isEditing && (
            <label
              className="absolute bottom-1 right-1 flex items-center justify-center w-10 h-10 bg-[#FF5F38] hover:bg-[#E54D26] text-white rounded-full shadow-lg border-2 border-white cursor-pointer transition transform hover:scale-105 z-20"
              title="Upload New Photo"
            >
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setProfileImage(reader.result as string);
                      showToast("Profile photo selected for upload", "success");
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          )}
        </div>

        {/* Center Name */}
        <h1 className="text-2xl sm:text-3xl font-black text-[#111827] mt-5 relative z-10 tracking-tight">
          {name}
        </h1>

        {/* Center Email */}
        <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 mt-1 relative z-10 font-mono">
          <Mail className="w-4 h-4 text-[#FF5F38]" />
          <span>{email}</span>
        </div>

        {/* Center Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FF5F38]/10 text-[#FF5F38] border border-[#FF5F38]/20">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student Leader</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <Hash className="w-3.5 h-3.5 text-slate-400" />
            <span>USN: {rollNumber}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{department} &bull; Semester {semester}</span>
          </span>
        </div>

        {/* Center Social Links (if present) */}
        {(github || linkedin) && !isEditing && (
          <div className="flex items-center justify-center gap-4 mt-5 relative z-10">
            {github && (
              <a
                href={github.startsWith("http") ? github : `https://${github}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-[#0B2E26] text-slate-700 hover:text-white border border-slate-200 text-xs font-bold transition shadow-xs"
              >
                <Github className="w-3.5 h-3.5" />
                <span>GitHub</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
            {linkedin && (
              <a
                href={linkedin.startsWith("http") ? linkedin : `https://${linkedin}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-[#0284C7] text-slate-700 hover:text-white border border-slate-200 text-xs font-bold transition shadow-xs"
              >
                <Linkedin className="w-3.5 h-3.5" />
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. DOWN THE DETAILS OF IT (Academic, Contact, Profiles, Bio, Skills)       */}
      {/* ========================================================================= */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        
        {/* Section A: Academic & Institutional Information */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
            <div className="w-8 h-8 rounded-xl bg-[#FF5F38]/10 text-[#FF5F38] flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Academic &amp; Institutional Details</h2>
              <p className="text-xs text-slate-500">Official university registration and enrolment information</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                disabled={!isEditing}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Roll Number / USN</label>
              <div className="relative">
                <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  disabled
                  value={rollNumber}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-600 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">College Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  disabled
                  value={email}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-600 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  disabled={!isEditing}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Department / Branch</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  disabled={!isEditing}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                >
                  <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                  <option value="Information Science & Engineering">Information Science & Engineering</option>
                  <option value="Artificial Intelligence & Data Science">Artificial Intelligence & Data Science</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Department of Computer Applications">Department of Computer Applications</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Academic Semester</label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  disabled={!isEditing}
                  value={semester}
                  onChange={(e) => setSemester(parseInt(e.target.value, 10))}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                >
                  <option value={5}>5th Semester (Mini Project)</option>
                  <option value={6}>6th Semester (Academic Project)</option>
                  <option value={7}>7th Semester (Major Project - Phase 1)</option>
                  <option value={8}>8th Semester (Final Capstone Thesis)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Section B: Professional Profiles & Links */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
            <div className="w-8 h-8 rounded-xl bg-[#0B2E26]/10 text-[#0B2E26] flex items-center justify-center">
              <Github className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Professional Links &amp; Profiles</h2>
              <p className="text-xs text-slate-500">Public code repositories and professional career networks</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">GitHub Repository URL</label>
              <div className="relative">
                <Github className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="url"
                  disabled={!isEditing}
                  placeholder="https://github.com/yourhandle"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">LinkedIn Profile URL</label>
              <div className="relative">
                <Linkedin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="url"
                  disabled={!isEditing}
                  placeholder="https://linkedin.com/in/yourhandle"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition disabled:opacity-85 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section C: Technical Skills & Specializations */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-6">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Technical Skills &amp; Domain Strengths</h2>
              <p className="text-xs text-slate-500">Frameworks, languages, and technical proficiencies for capstone evaluation</p>
            </div>
          </div>

          {/* Current Skills List */}
          <div className="flex flex-wrap gap-2 mb-4">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF2EC] text-[#0B2E26] font-bold text-xs border border-[#EADBD0] shadow-xs"
              >
                <span>{skill}</span>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="w-4 h-4 rounded-full hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>

          {/* Add Skill Controls when Editing */}
          {isEditing && (
            <div className="space-y-3 pt-3 border-t border-[#EADBD0]">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type a new skill (e.g. GraphQL, PyTorch)..."
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  className="flex-1 px-4 py-2 bg-[#FAF2EC] border border-[#EADBD0] rounded-xl text-xs font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30"
                />
                <button
                  type="button"
                  onClick={() => handleAddSkill()}
                  className="px-4 py-2 bg-[#0B2E26] hover:bg-[#07211C] text-emerald-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {/* Popular Skill Quick-Add Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className="font-bold text-[11px] text-slate-400">Quick add:</span>
                {popularSkills.filter(s => !skills.includes(s)).slice(0, 6).map((pop) => (
                  <button
                    key={pop}
                    type="button"
                    onClick={() => handleAddSkill(pop)}
                    className="px-2.5 py-0.5 rounded-lg bg-slate-100 hover:bg-[#FF5F38]/10 hover:text-[#FF5F38] text-[11px] font-semibold text-slate-600 transition cursor-pointer"
                  >
                    + {pop}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section D: Academic Statement & Bio */}
        <div className="bg-white border border-[#EADBD0] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EADBD0] mb-5">
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">Academic Statement &amp; Bio</h2>
              <p className="text-xs text-slate-500">Personal summary, capstone research interests, and career ambitions</p>
            </div>
          </div>

          {isEditing ? (
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell your mentor and reviewers about your project interests, engineering goals..."
              className="w-full p-4 bg-[#FAF2EC] border border-[#EADBD0] rounded-2xl text-sm font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF5F38]/30 transition leading-relaxed"
            />
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed font-medium bg-[#FAF2EC]/50 p-5 rounded-2xl border border-[#EADBD0]/60 whitespace-pre-wrap">
              {bio || "No biography provided yet. Click 'Edit Profile' above to add your academic statement."}
            </p>
          )}
        </div>

        {/* Bottom Save Changes Bar (when editing) */}
        {isEditing && (
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-6 py-3 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-xl border border-[#EADBD0] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 bg-[#FF5F38] hover:bg-[#E54D26] text-white font-bold text-sm rounded-xl shadow-lg shadow-[#FF5F38]/25 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Profile Changes</span>
            </button>
          </div>
        )}

      </form>

    </div>
  );
}
