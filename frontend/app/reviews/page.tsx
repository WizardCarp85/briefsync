"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Check,
  ClipboardCheck,
  Loader2,
  Lock,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import {
  DepartmentBadge,
  InferredBadge,
  StatusBadge,
} from "@/components/shared/badges";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { Project } from "@/types/project";
import type { ChangeWithContext } from "@/types/review";

export default function ReviewsPage() {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [pending, setPending] = useState<ChangeWithContext[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isReviewer = user?.role === "reviewer";

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }
    if (user.role !== "reviewer") {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }

    let active = true;
    async function load() {
      try {
        const [{ data: projData }, { data: pendingData }] = await Promise.all([
          api.get<Project[]>("/projects"),
          api.get<ChangeWithContext[]>("/changes/pending", {
            params: selectedProjectId
              ? { project_id: selectedProjectId }
              : undefined,
          }),
        ]);
        if (active) {
          setProjects(projData);
          setPending(pendingData);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to load pending review queue.");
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
  }, [isAuthenticated, user, selectedProjectId]);

  async function submitReview(
    changeId: string,
    decision: "approved" | "rejected"
  ) {
    setSubmittingId(changeId);
    try {
      await api.post<ChangeWithContext>(`/changes/${changeId}/review`, {
        decision,
        comment: comments[changeId] || undefined,
      });
      toast.success(
        decision === "approved"
          ? "Change approved and department notifications sent."
          : "Change rejected and recorded in review history."
      );
      setPending((prev) => prev.filter((item) => item.id !== changeId));
      setComments((prev) => {
        const next = { ...prev };
        delete next[changeId];
        return next;
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        toast.error(
          typeof detail === "string" ? detail : "Unable to submit review."
        );
      } else {
        toast.error("Unable to submit review.");
      }
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {user?.organisation.name} Governance
            </p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
              Review Queue
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Inspect evidence-backed AI changes and approve or reject updates
              before publishing to departments.
            </p>
          </div>

          {isReviewer && (
            <div className="w-full sm:w-56">
              <label
                htmlFor="review-project-filter"
                className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]"
              >
                Filter by Project
              </label>
              <select
                id="review-project-filter"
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
          )}
        </header>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading review queue
          </div>
        ) : !isReviewer ? (
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
            <Lock className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
            <h2 className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
              Reviewer access required
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Only Reviewers can approve or reject AI-detected project changes.
            </p>
          </section>
        ) : error ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error}
          </div>
        ) : pending.length === 0 ? (
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
            <ClipboardCheck className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
              All caught up
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              There are no pending changes awaiting review.
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            {pending.map((change) => {
              const busy = submittingId === change.id;
              return (
                <article
                  key={change.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] text-[var(--text-muted)]">
                        {change.project_name} &middot; V
                        {change.old_version_number} to V
                        {change.new_version_number}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                          {change.field_name}
                        </h2>
                        <StatusBadge status={change.status} />
                        {change.is_inferred && <InferredBadge />}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {change.affected_departments.map((dept) => (
                        <DepartmentBadge key={dept} department={dept} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-[var(--status-rejected-fg)]/25 bg-[var(--status-rejected-bg)]/70 p-3">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--status-rejected-fg)]">
                        Old Value
                      </p>
                      <p className="mt-1 font-mono text-[13px] font-medium text-[var(--text-primary)]">
                        {change.old_value}
                      </p>
                      <p className="mt-2 border-t border-[var(--status-rejected-fg)]/20 pt-2 font-mono text-[12px] text-[var(--text-secondary)]">
                        &ldquo;{change.old_evidence}&rdquo;
                      </p>
                    </div>

                    <div className="rounded-lg border border-[var(--status-approved-fg)]/25 bg-[var(--status-approved-bg)]/70 p-3">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--status-approved-fg)]">
                        New Value
                      </p>
                      <p className="mt-1 font-mono text-[13px] font-medium text-[var(--text-primary)]">
                        {change.new_value}
                      </p>
                      <p className="mt-2 border-t border-[var(--status-approved-fg)]/20 pt-2 font-mono text-[12px] text-[var(--text-secondary)]">
                        &ldquo;{change.new_evidence}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3.5 py-2.5 text-[13px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-muted)]">
                      Suggested action:{" "}
                    </span>
                    {change.suggested_action}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor={`comment-${change.id}`}
                        className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]"
                      >
                        Reviewer comment (optional)
                      </label>
                      <input
                        id={`comment-${change.id}`}
                        type="text"
                        value={comments[change.id] || ""}
                        onChange={(e) =>
                          setComments((prev) => ({
                            ...prev,
                            [change.id]: e.target.value,
                          }))
                        }
                        placeholder="Add verification notes or rejection reason..."
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-primary)] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void submitReview(change.id, "rejected")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-rejected-fg)]/40 bg-[var(--status-rejected-bg)] px-4 py-2 text-[13px] font-medium text-[var(--status-rejected-fg)] hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                        Reject
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void submitReview(change.id, "approved")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-approved-fg)]/40 bg-[var(--status-approved-bg)] px-4 py-2 text-[13px] font-medium text-[var(--status-approved-fg)] hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
