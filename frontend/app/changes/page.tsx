"use client";

import { useEffect, useState } from "react";
import { GitCompareArrows, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DepartmentBadge, StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { Project } from "@/types/project";
import type { ChangeWithContext } from "@/types/review";

export default function ApprovedChangesPage() {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [changes, setChanges] = useState<ChangeWithContext[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    async function load() {
      try {
        const [{ data: projData }, { data: approvedData }] = await Promise.all([
          api.get<Project[]>("/projects"),
          api.get<ChangeWithContext[]>("/changes/approved", {
            params: selectedProjectId
              ? { project_id: selectedProjectId }
              : undefined,
          }),
        ]);
        if (active) {
          setProjects(projData);
          setChanges(approvedData);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to load approved changes.");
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
  }, [isAuthenticated, selectedProjectId]);

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          eyebrow={`${user?.organisation.name} Published Feed`}
          title="Approved Changes"
          description="Verified project brief updates approved by a Reviewer and published across departments."
          action={
            <div className="w-full sm:w-56">
              <label
                htmlFor="changes-project-filter"
                className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-zinc-500"
              >
                Filter by Project
              </label>
              <select
                id="changes-project-filter"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="input-obsidian py-2 text-[13px]"
              >
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading approved changes
          </div>
        ) : error ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            {error}
          </div>
        ) : changes.length === 0 ? (
          <EmptyState
            icon={GitCompareArrows}
            title="No approved changes yet"
            description="Approved project brief updates will appear here once reviewed."
          />
        ) : (
          <div className="space-y-3.5">
            {changes.map((change) => (
              <article
                key={change.id}
                id={`change-${change.id}`}
                className="obsidian-card p-6 hover:border-white/[0.12]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      {change.project_name} &middot; V
                      {change.old_version_number} to V
                      {change.new_version_number}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-semibold text-zinc-50">
                        {change.field_name}
                      </h2>
                      <StatusBadge status={change.status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {change.affected_departments.map((dept) => (
                      <DepartmentBadge key={dept} department={dept} />
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border border-red-500/15 bg-red-500/[0.06] p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-red-400">
                      Previous Value
                    </p>
                    <p className="mt-1 font-mono text-[13px] text-zinc-100">
                      {change.old_value}
                    </p>
                  </div>
                  <div className="rounded-md border border-emerald-500/15 bg-emerald-500/[0.06] p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                      Approved Value
                    </p>
                    <p className="mt-1 font-mono text-[13px] text-zinc-100">
                      {change.new_value}
                    </p>
                  </div>
                </div>

                {change.latest_decision && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-[12px] text-zinc-400">
                    <span>
                      Approved by{" "}
                      <strong className="font-medium text-zinc-100">
                        {change.latest_decision.reviewer_name}
                      </strong>
                      {change.latest_decision.comment
                        ? ` — "${change.latest_decision.comment}"`
                        : ""}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {new Date(
                        change.latest_decision.created_at
                      ).toLocaleString()}
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
