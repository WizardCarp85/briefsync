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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-app)] gap-4">
      <div className="flex items-center gap-2.5">
        <BriefSyncLogo size={28} />
        <span className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
          BriefSync
        </span>
      </div>
      <div className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
        Loading workspace
      </div>
    </main>
  );
}
