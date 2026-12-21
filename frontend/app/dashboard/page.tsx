"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  FolderKanban,
  GitCompareArrows,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DepartmentBadge, StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { DashboardSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { DashboardData } from "@/types/dashboard";

const ROLE_SUMMARIES = {
  designer:
    "Overview of organisation projects, brief revisions, and AI comparison runs.",
  reviewer:
    "Pending change queue, approval totals, and cross-department impacts.",
  marketing:
    "Published, reviewer-approved project updates and department alerts.",
} as const;

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    async function load() {
      try {
        const { data: res } = await api.get<DashboardData>("/dashboard");
        if (active) {
          setData(res);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to load dashboard summary.");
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
  }, [isAuthenticated]);

  if (!user) {
    return null;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          eyebrow={`${user.organisation.name} Workspace`}
          title="Dashboard"
          description={ROLE_SUMMARIES[user.role]}
          action={
            user.role === "reviewer" ? (
              <Link
                href="/reviews"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--brand-hover)] transition-colors"
              >
                <ClipboardCheck className="h-4 w-4" />
                Open Review Queue
              </Link>
            ) : (
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--brand-hover)] transition-colors"
              >
                <FolderKanban className="h-4 w-4" />
                View Projects
              </Link>
            )
          }
        />

        {loading ? (
          <DashboardSkeleton />
        ) : error || !data ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error || "Dashboard unavailable."}
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Projects"
                value={data.project_count}
                hint={`${data.organisation_name} organisation`}
                icon={FolderKanban}
              />

              {data.role !== "marketing" && (
                <StatCard
                  label="Pending Reviews"
                  value={data.pending_reviews_count ?? 0}
                  hint="Awaiting reviewer decision"
                  icon={Clock}
                />
              )}

              {data.role === "designer" && (
                <StatCard
                  label="Brief Versions"
                  value={data.document_count ?? 0}
                  hint={`${data.comparison_count ?? 0} comparisons run`}
                  icon={FileText}
                />
              )}

              <StatCard
                label="Approved Changes"
                value={data.approved_changes_count}
                hint="Published updates"
                icon={CheckCircle2}
              />

              {data.role !== "designer" && (
                <StatCard
                  label="Notifications"
                  value={data.notifications_count}
                  hint="Department alerts issued"
                  icon={Bell}
                />
              )}
            </section>

            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                  {data.role === "marketing"
                    ? "Recent Approved Changes"
                    : "Recent Activity"}
                </h2>
                <Link
                  href={
                    data.role === "reviewer" &&
                    (data.pending_reviews_count ?? 0) > 0
                      ? "/reviews"
                      : "/changes"
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-primary)] hover:text-[var(--brand-hover)]"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {data.recent_activity.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={GitCompareArrows}
                    title="No activity yet"
                    description={
                      data.role === "marketing"
                        ? "Approved project changes will appear here once reviewed."
                        : "Upload brief versions and run a comparison to see detected changes."
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <tr>
                        <th className="px-5 py-3 font-medium">Change</th>
                        <th className="px-5 py-3 font-medium">Project</th>
                        <th className="px-5 py-3 font-medium">Departments</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {data.recent_activity.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                        >
                          <td className="px-5 py-3">
                            <p className="font-medium text-[var(--text-primary)]">
                              {item.field_name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                              {item.old_value} -&gt; {item.new_value}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-[var(--text-secondary)]">
                            {item.project_name}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap gap-1">
                              {item.affected_departments.map((dept) => (
                                <DepartmentBadge
                                  key={dept}
                                  department={dept}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <StatusBadge status={item.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {data.role === "designer" && data.recent_documents.length > 0 && (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                <div className="border-b border-[var(--border-subtle)] px-5 py-4">
                  <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    Recent Documents
                  </h2>
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {data.recent_documents.map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/projects/${doc.project_id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex rounded bg-[var(--brand-tint)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--brand-primary)]">
                          V{doc.version_number}
                        </span>
                        <div>
                          <p className="text-[13px] font-medium text-[var(--text-primary)]">
                            {doc.filename}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {doc.project_name}
                          </p>
                        </div>
                      </div>
                      <span className="text-[12px] text-[var(--text-secondary)]">
                        {new Date(doc.created_at).toLocaleString()}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
