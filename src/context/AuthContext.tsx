"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { SafeUser } from "@/types";

interface AuthContextType {
  user: SafeUser | null;
  loading: boolean;
  login: (user: SafeUser) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthModalOpen: boolean;
  authModalTab: "login" | "register" | "forgot";
  authModalPrefill?: {
    role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "REVIEWER";
    email?: string;
    password?: string;
  };
  openAuthModal: (
    tab?: "login" | "register" | "forgot",
    prefill?: {
      role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "REVIEWER";
      email?: string;
      password?: string;
    }
  ) => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register" | "forgot">("login");
  const [authModalPrefill, setAuthModalPrefill] = useState<{
    role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "REVIEWER";
    email?: string;
    password?: string;
  } | undefined>(undefined);
  const router = useRouter();

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = (userData: SafeUser) => {
    setUser(userData);
    setIsAuthModalOpen(false);
    if (userData.role === "COORDINATOR") {
      router.push("/coordinator");
    } else if (userData.role === "REVIEWER") {
      router.push("/reviewer");
    } else if (userData.role === "TEACHER" || userData.role === "HOD") {
      router.push("/mentor");
    } else {
      router.push("/student");
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      router.push("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const openAuthModal = (
    tab: "login" | "register" | "forgot" = "login",
    prefill?: {
      role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "REVIEWER";
      email?: string;
      password?: string;
    }
  ) => {
    setAuthModalTab(tab);
    setAuthModalPrefill(prefill);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalPrefill(undefined);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        refreshUser,
        isAuthModalOpen,
        authModalTab,
        authModalPrefill,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
