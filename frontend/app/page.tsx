"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { BriefSyncLogo } from "@/components/shared/logo";
import { useAuth } from "@/context/auth-context";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      router.replace(isAuthenticated ? "/dashboard" : "/login");
    }
  }, [isLoading, isAuthenticated, router]);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090A0F] gap-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(59, 130, 246, 0.10), transparent 50%)",
        }}
      />
      <div className="relative flex items-center gap-3">
        <BriefSyncLogo size={32} />
        <span className="text-[22px] font-semibold tracking-tight text-zinc-50">
          BriefSync
        </span>
      </div>
      <div className="relative flex items-center gap-2 text-[13px] text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
        Loading workspace
      </div>
    </main>
  );
}
