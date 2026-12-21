"use client";

import { useEffect, useState } from "react";
import { GitCompareArrows, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DepartmentBadge, StatusBadge } from "@/components/shared/badges";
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
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {user?.organisation.name} Published Feed
            </p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
              Approved Changes
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Verified project brief updates approved by a Reviewer and
              published across departments.
            </p>
          </div>

          <div className="w-full sm:w-56">
            <label
              htmlFor="changes-project-filter"
              className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]"
            >
              Filter by Project
            </label>
            <select
              id="changes-project-filter"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading approved changes
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error}
          </div>
        ) : changes.length === 0 ? (
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
            <GitCompareArrows className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
              No approved changes yet
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Approved project brief updates will appear here once reviewed.
            </p>
          </section>
        ) : (
          <div className="space-y-3">
            {changes.map((change) => (
              <article
                key={change.id}
                id={`change-${change.id}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] text-[var(--text-muted)]">
                      {change.project_name} &middot; V{change.old_version_number} to V
                      {change.new_version_number}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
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
                  <div className="rounded-lg border border-[var(--status-rejected-fg)]/25 bg-[var(--status-rejected-bg)]/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--status-rejected-fg)]">
                      Previous Value
                    </p>
                    <p className="mt-1 font-mono text-[13px] text-[var(--text-primary)]">
                      {change.old_value}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--status-approved-fg)]/25 bg-[var(--status-approved-bg)]/60 p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--status-approved-fg)]">
                      Approved Value
                    </p>
                    <p className="mt-1 font-mono text-[13px] text-[var(--text-primary)]">
                      {change.new_value}
                    </p>
                  </div>
                </div>

                {change.latest_decision && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[12px] text-[var(--text-secondary)]">
                    <span>
                      Approved by{" "}
                      <strong className="font-medium text-[var(--text-primary)]">
                        {change.latest_decision.reviewer_name}
                      </strong>
                      {change.latest_decision.comment
                        ? ` — "${change.latest_decision.comment}"`
                        : ""}
                    </span>
                    <span className="text-[var(--text-muted)]">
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
