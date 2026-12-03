import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  PORTAL_COOKIE_NAMES,
  PortalKey,
  normalizePortalKey,
  resolvePortalContext,
} from "@/lib/auth";

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const portal = resolvePortalContext(normalizePortalKey(searchParams.get("portal")));

  const response = NextResponse.json({ success: true, message: "Logged out successfully" });
  const clearCookie = (name: string) => {
    response.cookies.set({
      name,
      value: "",
      httpOnly: true,
      expires: new Date(0),
      path: "/",
    });
  };

  if (portal) {
    clearCookie(PORTAL_COOKIE_NAMES[portal]);
    clearCookie(AUTH_COOKIE_NAME);
  } else {
    clearCookie(AUTH_COOKIE_NAME);
    (Object.keys(PORTAL_COOKIE_NAMES) as PortalKey[]).forEach((key) => {
      clearCookie(PORTAL_COOKIE_NAMES[key]);
    });
  }

  return response;
}
