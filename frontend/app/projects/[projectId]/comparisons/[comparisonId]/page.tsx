"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ComparisonView } from "@/components/comparisons/comparison-view";
import { AppShell } from "@/components/layout/app-shell";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { ComparisonDetail } from "@/types/comparison";

function ComparisonDetailContent() {
  const params = useParams<{ projectId: string; comparisonId: string }>();
  const projectId = params?.projectId;
  const comparisonId = params?.comparisonId;
  const { user, isAuthenticated } = useAuth();

  const [comparison, setComparison] = useState<ComparisonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !comparisonId) {
      return;
    }

    let active = true;
    async function load() {
      try {
        const { data } = await api.get<ComparisonDetail>(
          `/comparisons/${comparisonId}`
        );
        if (active) {
          setComparison(data);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Comparison not found or you do not have access.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, comparisonId]);

  async function handleRetry() {
    if (!comparisonId) {
      return;
    }
    setRetrying(true);
    try {
      const { data } = await api.post<ComparisonDetail>(
        `/comparisons/${comparisonId}/retry`
      );
      setComparison(data);
      if (data.status === "completed") {
        toast.success(`Comparison completed (${data.changes.length} changes).`);
      } else {
        toast.error("Retry failed. Check the error message.");
      }
    } catch {
      toast.error("Unable to retry comparison.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={projectId ? `/projects/${projectId}` : "/projects"}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Project
        </Link>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading comparison
          </div>
        ) : error || !comparison ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error || "Comparison not found."}
          </div>
        ) : (
          <>
            <header className="border-b border-[var(--border-subtle)] pb-5">
              <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                AI Document Comparison
              </p>
              <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
                V{comparison.old_document.version_number} vs V
                {comparison.new_document.version_number}
              </h1>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Created on {new Date(comparison.created_at).toLocaleString()}
              </p>
            </header>

            <ComparisonView
              comparison={comparison}
              canRetry={user?.role === "designer"}
              retrying={retrying}
              onRetry={() => void handleRetry()}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function ComparisonDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)]">
          <div className="flex items-center gap-2 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading comparison
          </div>
        </div>
      }
    >
      <ComparisonDetailContent />
    </Suspense>
  );
}
