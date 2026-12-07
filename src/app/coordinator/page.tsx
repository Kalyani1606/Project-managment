"use client";

import React, { Suspense } from "react";
import CoordinatorPortal from "@/components/portals/CoordinatorPortal";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="student-portal-theme p-8 text-center text-sm text-slate-600 font-semibold">
          Loading Coordinator Portal...
        </div>
      }
    >
      <CoordinatorPortal />
    </Suspense>
  );
}
