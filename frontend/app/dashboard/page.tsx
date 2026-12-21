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
              <Link href="/reviews" className="btn-primary">
                <ClipboardCheck className="h-4 w-4" />
                Open Review Queue
              </Link>
            ) : (
              <Link href="/projects" className="btn-primary">
                <FolderKanban className="h-4 w-4" />
                View Projects
              </Link>
            )
          }
        />

        {loading ? (
          <DashboardSkeleton />
        ) : error || !data ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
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
                accent="blue"
              />

              {data.role !== "marketing" && (
                <StatCard
                  label="Pending Reviews"
                  value={data.pending_reviews_count ?? 0}
                  hint="Awaiting reviewer decision"
                  icon={Clock}
                  accent="amber"
                />
              )}

              {data.role === "designer" && (
                <StatCard
                  label="Brief Versions"
                  value={data.document_count ?? 0}
                  hint={`${data.comparison_count ?? 0} comparisons run`}
                  icon={FileText}
                  accent="indigo"
                />
              )}

              <StatCard
                label="Approved Changes"
                value={data.approved_changes_count}
                hint="Published updates"
                icon={CheckCircle2}
                accent="emerald"
              />

              {data.role !== "designer" && (
                <StatCard
                  label="Notifications"
                  value={data.notifications_count}
                  hint="Department alerts issued"
                  icon={Bell}
                  accent="indigo"
                />
              )}
            </section>

            <section className="obsidian-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                <h2 className="text-[16px] font-semibold text-zinc-50">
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
                  className="group inline-flex items-center gap-1 text-[12px] font-medium text-blue-400 transition-colors hover:text-blue-300"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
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
                    <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Change</th>
                        <th className="px-5 py-3 font-medium">Project</th>
                        <th className="px-5 py-3 font-medium">Departments</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {data.recent_activity.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors duration-150 hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-zinc-100">
                              {item.field_name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                              {item.old_value} -&gt; {item.new_value}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-zinc-400">
                            {item.project_name}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              {item.affected_departments.map((dept) => (
                                <DepartmentBadge
                                  key={dept}
                                  department={dept}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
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
              <section className="obsidian-card overflow-hidden">
                <div className="border-b border-white/[0.06] px-5 py-4">
                  <h2 className="text-[16px] font-semibold text-zinc-50">
                    Recent Documents
                  </h2>
                </div>
                <div className="divide-y divide-white/[0.05]">
                  {data.recent_documents.map((doc) => (
                    <Link
                      key={doc.id}
                      href={`/projects/${doc.project_id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-white/[0.025]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-300">
                          V{doc.version_number}
                        </span>
                        <div>
                          <p className="text-[13px] font-medium text-zinc-100">
                            {doc.filename}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {doc.project_name}
                          </p>
                        </div>
                      </div>
                      <span className="text-[12px] text-zinc-400">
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
