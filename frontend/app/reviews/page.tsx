"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { Check, ClipboardCheck, Loader2, Lock, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import {
  DepartmentBadge,
  InferredBadge,
  StatusBadge,
} from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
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
  const [confirmAction, setConfirmAction] = useState<{
    change: ChangeWithContext;
    decision: "approved" | "rejected";
  } | null>(null);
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
        <PageHeader
          eyebrow={`${user?.organisation.name} Governance`}
          title="Review Queue"
          description="Inspect evidence-backed AI changes and approve or reject updates before publishing to departments."
          action={
            isReviewer ? (
              <div className="w-full sm:w-56">
                <label
                  htmlFor="review-project-filter"
                  className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-zinc-500"
                >
                  Filter by Project
                </label>
                <select
                  id="review-project-filter"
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
            ) : undefined
          }
        />

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading review queue
          </div>
        ) : !isReviewer ? (
          <EmptyState
            icon={Lock}
            title="Reviewer access required"
            description="Only Reviewers can approve or reject AI-detected project changes."
          />
        ) : error ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            {error}
          </div>
        ) : pending.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="All caught up"
            description="There are no pending changes awaiting review."
          />
        ) : (
          <div className="space-y-4">
            {pending.map((change) => {
              const busy = submittingId === change.id;
              return (
                <article key={change.id} className="obsidian-card p-6">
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
                    <div className="rounded-md border border-red-500/15 bg-red-500/[0.06] p-3.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-red-400">
                        Old Value
                      </p>
                      <p className="mt-1 font-mono text-[13px] font-medium text-zinc-100">
                        {change.old_value}
                      </p>
                      <p className="mt-2.5 border-t border-red-500/15 pt-2 font-mono text-[12px] text-zinc-400">
                        &ldquo;{change.old_evidence}&rdquo;
                      </p>
                    </div>

                    <div className="rounded-md border border-emerald-500/15 bg-emerald-500/[0.06] p-3.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                        New Value
                      </p>
                      <p className="mt-1 font-mono text-[13px] font-medium text-zinc-100">
                        {change.new_value}
                      </p>
                      <p className="mt-2.5 border-t border-emerald-500/15 pt-2 font-mono text-[12px] text-zinc-400">
                        &ldquo;{change.new_evidence}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-md border border-white/[0.06] bg-[#0A0C12] px-4 py-3 text-[13px] text-zinc-300">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      Suggested action:{" "}
                    </span>
                    {change.suggested_action}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor={`comment-${change.id}`}
                        className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500"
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
                        className="input-obsidian py-2 text-[13px]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setConfirmAction({ change, decision: "rejected" })
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-500/25 bg-red-500/10 px-4 py-2 text-[13px] font-medium text-red-400 transition-all duration-200 hover:border-red-500/40 hover:bg-red-500/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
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
                        onClick={() =>
                          setConfirmAction({ change, decision: "approved" })
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-4 py-2 text-[13px] font-medium text-emerald-400 transition-all duration-200 hover:border-emerald-500/40 hover:bg-emerald-500/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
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

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.decision === "approved"
            ? `Approve "${confirmAction.change.field_name}"?`
            : `Reject "${confirmAction?.change.field_name}"?`
        }
        description={
          confirmAction?.decision === "approved"
            ? `This will publish "${confirmAction.change.new_value}" for ${confirmAction.change.project_name} and notify affected departments (${confirmAction.change.affected_departments.join(", ")}). This decision cannot be undone.`
            : `This will reject the proposed change for ${confirmAction?.change.project_name} and record your decision in the audit history. No department notifications will be sent.`
        }
        confirmLabel={
          confirmAction?.decision === "approved"
            ? "Confirm Approve"
            : "Confirm Reject"
        }
        tone={confirmAction?.decision === "approved" ? "success" : "danger"}
        icon={confirmAction?.decision === "approved" ? "approve" : "reject"}
        loading={
          confirmAction !== null && submittingId === confirmAction.change.id
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          const { change, decision } = confirmAction;
          void submitReview(change.id, decision).finally(() =>
            setConfirmAction(null)
          );
        }}
      />
    </AppShell>
  );
}
