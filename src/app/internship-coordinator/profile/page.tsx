"use client";

import React, { Suspense } from "react";
import InternshipCoordinatorPortal from "@/components/portals/InternshipCoordinatorPortal";

export default function InternshipCoordinatorProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="student-portal-theme p-8 text-center text-sm text-slate-600 font-semibold">
          Loading Internship Coordinator Profile...
        </div>
      }
    >
      <InternshipCoordinatorPortal initialTab="profile" />
    </Suspense>
  );
}
