"use client";
import React from "react";
import StudentPortal from "@/components/portals/StudentPortal";

export default function Page() {
  return <StudentPortal defaultTab="semester" activeSection="team" />;
}
