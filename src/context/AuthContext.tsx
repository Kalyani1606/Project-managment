"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { SafeUser } from "@/types";

type PortalKey = "student" | "mentor" | "reviewer" | "coordinator" | "internship-coordinator";

function getPortalFromPathname(pathname?: string | null): PortalKey | null {
  if (!pathname) return null;
  if (pathname.startsWith("/internship-coordinator")) return "internship-coordinator";
  if (pathname.startsWith("/coordinator")) return "coordinator";
  if (pathname.startsWith("/reviewer")) return "reviewer";
  if (pathname.startsWith("/mentor")) return "mentor";
  if (pathname.startsWith("/student")) return "student";
  return null;
}

function doesRoleMatchPortal(role: string | undefined, portal: PortalKey | null): boolean {
  if (!portal || !role) return true;
  if (portal === "internship-coordinator") return role === "INTERNSHIP_COORDINATOR" || role === "COORDINATOR" || role === "HOD";
  if (portal === "coordinator") return role === "COORDINATOR" || role === "HOD";
  if (portal === "reviewer") return role === "REVIEWER";
  if (portal === "mentor") return role === "TEACHER" || role === "HOD";
  return role === "STUDENT";
}

function getPortalForUserRole(role?: string | null): PortalKey {
  if (role === "INTERNSHIP_COORDINATOR") return "internship-coordinator";
  if (role === "COORDINATOR" || role === "HOD") return "coordinator";
  if (role === "REVIEWER") return "reviewer";
  if (role === "TEACHER" || role === "MENTOR") return "mentor";
  return "student";
}

function getTabTokenStorageKey(portal: PortalKey): string {
  return `ph_tab_token_${portal}`;
}

interface AuthContextType {
  user: SafeUser | null;
  loading: boolean;
  login: (user: SafeUser, sessionToken?: string, redirectPath?: string | null) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthModalOpen: boolean;
  authModalTab: "login" | "register" | "forgot";
  authModalPrefill?: {
    role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "INTERNSHIP_COORDINATOR" | "REVIEWER";
    email?: string;
    password?: string;
  };
  openAuthModal: (
    tab?: "login" | "register" | "forgot",
    prefill?: {
      role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "INTERNSHIP_COORDINATOR" | "REVIEWER";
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
  const [loadedPortal, setLoadedPortal] = useState<PortalKey | null | "init">("init");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register" | "forgot">("login");
  const [authModalPrefill, setAuthModalPrefill] = useState<{
    role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "INTERNSHIP_COORDINATOR" | "REVIEWER";
    email?: string;
    password?: string;
  } | undefined>(undefined);
  const router = useRouter();
  const pathname = usePathname();
  const currentPortal = getPortalFromPathname(pathname);
  const authEpochRef = useRef<number>(0);

  useEffect(() => {
    if (!currentPortal || typeof window === "undefined") return;
    const origFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;
      if (url.startsWith("/api/")) {
        const headers = new Headers(
          init?.headers || (input instanceof Request ? input.headers : undefined)
        );
        if (!headers.has("x-portal-role")) {
          headers.set("x-portal-role", currentPortal);
        }
        const tabToken = window.sessionStorage.getItem(getTabTokenStorageKey(currentPortal));
        if (tabToken && !headers.has("x-tab-auth-token")) {
          headers.set("x-tab-auth-token", tabToken);
        }
        return origFetch(input, { ...init, headers });
      }
      return origFetch(input, init);
    };
    return () => {
      window.fetch = origFetch;
    };
  }, [currentPortal]);

  const skipSyncPortalRef = useRef<PortalKey | null>(null);

  const refreshUser = useCallback(async () => {
    const requestEpoch = ++authEpochRef.current;
    const requestPortal = currentPortal;
    try {
      const endpoint = requestPortal
        ? `/api/auth/me?portal=${requestPortal}`
        : "/api/auth/me";
      const reqHeaders: Record<string, string> = {};
      if (requestPortal) {
        reqHeaders["x-portal-role"] = requestPortal;
        if (typeof window !== "undefined") {
          const tabToken = window.sessionStorage.getItem(getTabTokenStorageKey(requestPortal));
          if (tabToken) {
            reqHeaders["x-tab-auth-token"] = tabToken;
          }
        }
      }
      const res = await fetch(endpoint, {
        cache: "no-store",
        ...(Object.keys(reqHeaders).length > 0 ? { headers: reqHeaders } : {}),
      });
      if (requestEpoch !== authEpochRef.current) return;

      if (res.ok) {
        const data = await res.json();
        if (requestEpoch !== authEpochRef.current) return;
        if (data?.user) {
          setUser((prev) =>
            prev && prev.id === data.user.id
              ? {
                  ...prev,
                  ...data.user,
                  studentProfile: data.user.studentProfile ?? prev.studentProfile,
                  teacherProfile: data.user.teacherProfile ?? prev.teacherProfile,
                  reviewerProfile: data.user.reviewerProfile ?? prev.reviewerProfile,
                }
              : data.user
          );
        } else if (data?.authenticated === false) {
          setUser(null);
        }
      } else if (res.status === 401 || res.status === 403) {
        setUser(null);
      }
    } catch (err) {
      // Preserve currently signed-in portal user on transient network hiccups
    } finally {
      if (requestEpoch === authEpochRef.current) {
        setLoadedPortal(requestPortal);
        setLoading(false);
      }
    }
  }, [currentPortal]);

  const lastAuthSyncRef = useRef<number>(0);

  useEffect(() => {
    if (currentPortal && skipSyncPortalRef.current === currentPortal) {
      skipSyncPortalRef.current = null;
      setLoadedPortal(currentPortal);
      setLoading(false);
      return;
    }
    const hasMatchingUser = Boolean(user && (!currentPortal || doesRoleMatchPortal(user.role, currentPortal)));
    if (!hasMatchingUser) {
      setLoading(true);
    }
    refreshUser();
  }, [refreshUser]);

  // Keep active user synced across tabs when another tab logs into a different account (throttled)
  useEffect(() => {
    if (!currentPortal || typeof window === "undefined") return;
    const handleFocusSync = () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastAuthSyncRef.current < 25000) return;
      lastAuthSyncRef.current = now;
      refreshUser();
    };
    window.addEventListener("focus", handleFocusSync);
    document.addEventListener("visibilitychange", handleFocusSync);
    return () => {
      window.removeEventListener("focus", handleFocusSync);
      document.removeEventListener("visibilitychange", handleFocusSync);
    };
  }, [currentPortal, refreshUser]);

  const portalPending = currentPortal !== null && loadedPortal !== currentPortal;
  const effectiveLoading = loading || portalPending;
  const effectiveUser =
    portalPending || (user && !doesRoleMatchPortal(user.role, currentPortal)) ? null : user;

  const login = (userData: SafeUser, sessionToken?: string, redirectPath?: string | null) => {
    authEpochRef.current += 1;
    lastAuthSyncRef.current = Date.now();
    const rawRedirect = redirectPath && redirectPath.startsWith("/") ? redirectPath : null;
    const redirectPortal = getPortalFromPathname(rawRedirect);
    const safeRedirect =
      rawRedirect && (!redirectPortal || doesRoleMatchPortal(userData.role, redirectPortal))
        ? rawRedirect
        : null;

    let destination = "/student";
    let destinationPortal: PortalKey = "student";
    if (userData.role === "INTERNSHIP_COORDINATOR") {
      destinationPortal = redirectPortal || "internship-coordinator";
      destination = safeRedirect || "/internship-coordinator";
    } else if (userData.role === "COORDINATOR") {
      destinationPortal = redirectPortal || "coordinator";
      destination = safeRedirect || "/coordinator";
    } else if (userData.role === "REVIEWER") {
      destinationPortal = "reviewer";
      destination = safeRedirect || "/reviewer";
    } else if (userData.role === "TEACHER" || userData.role === "HOD") {
      destinationPortal = redirectPortal === "coordinator" ? "coordinator" : "mentor";
      destination = safeRedirect || "/mentor";
    } else {
      destinationPortal = "student";
      destination = safeRedirect || "/student";
    }

    if (typeof window !== "undefined" && sessionToken) {
      const targetPortal = getPortalForUserRole(userData.role);
      window.sessionStorage.setItem(getTabTokenStorageKey(targetPortal), sessionToken);
      if (destinationPortal !== targetPortal) {
        window.sessionStorage.setItem(getTabTokenStorageKey(destinationPortal), sessionToken);
      }
    }
    skipSyncPortalRef.current = destinationPortal;
    setUser(userData);
    setLoadedPortal(destinationPortal);
    setLoading(false);
    setIsAuthModalOpen(false);
    router.push(destination);
  };

  const logout = async () => {
    authEpochRef.current += 1;
    skipSyncPortalRef.current = null;
    try {
      if (typeof window !== "undefined") {
        if (currentPortal) {
          window.sessionStorage.removeItem(getTabTokenStorageKey(currentPortal));
        } else {
          (["student", "mentor", "reviewer", "coordinator", "internship-coordinator"] as PortalKey[]).forEach((p) => {
            window.sessionStorage.removeItem(getTabTokenStorageKey(p));
          });
        }
      }
      const endpoint = currentPortal
        ? `/api/auth/logout?portal=${currentPortal}`
        : "/api/auth/logout";
      await fetch(endpoint, { method: "POST" });
      if (typeof window !== "undefined") {
        window.location.assign("/");
      } else {
        setUser(null);
        router.push("/");
      }
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const openAuthModal = (
    tab: "login" | "register" | "forgot" = "login",
    prefill?: {
      role?: "STUDENT" | "MENTOR" | "COORDINATOR" | "INTERNSHIP_COORDINATOR" | "REVIEWER";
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
        user: effectiveUser,
        loading: effectiveLoading,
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
