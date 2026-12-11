import { Suspense } from "react";
import { BhaiWorkspaceLoader } from "@/components/layout/BhaiWorkspaceLoader";

function WorkspaceSkeleton() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-50 text-xs text-slate-500">
      Loading Brainheaters AI – Bhai workspace...
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <BhaiWorkspaceLoader />
    </Suspense>
  );
}
