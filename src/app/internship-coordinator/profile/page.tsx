"use client";

import React, { Suspense } from "react";
import InternshipCoordinatorPortal from "@/components/portals/InternshipCoordinatorPortal";

export default function InternshipCoordinatorProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500 font-semibold">
          Loading Internship Coordinator Profile...
        </div>
      }
    >
      <InternshipCoordinatorPortal initialTab="profile" />
    </Suspense>
  );
}
