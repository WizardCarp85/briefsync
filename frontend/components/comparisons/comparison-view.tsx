"use client";

import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import {
  DepartmentBadge,
  InferredBadge,
  StatusBadge,
} from "@/components/shared/badges";
import type { ComparisonDetail } from "@/types/comparison";

type ComparisonViewProps = {
  comparison: ComparisonDetail;
  canRetry: boolean;
  retrying: boolean;
  onRetry: () => void;
};

export function ComparisonView({
  comparison,
  canRetry,
  retrying,
  onRetry,
}: ComparisonViewProps) {
  return (
    <div className="space-y-6">
      {comparison.status === "failed" && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-5 py-4"
        >
          <div className="flex items-start gap-2.5 text-[13px] text-[var(--status-rejected-fg)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">AI comparison failed</p>
              <p className="mt-0.5 opacity-90">
                {comparison.error_message ||
                  "The AI provider returned an error. Uploaded documents remain preserved."}
              </p>
            </div>
          </div>

          {canRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-rejected-fg)]/40 bg-[var(--bg-card)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {retrying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {retrying ? "Retrying" : "Retry Comparison"}
            </button>
          )}
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--status-rejected-fg)]">
              Previous Version (V{comparison.old_document.version_number})
            </span>
            <span className="truncate text-[12px] text-[var(--text-muted)]">
              {comparison.old_document.filename}
            </span>
          </div>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-3.5 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
            {comparison.old_document.content}
          </pre>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--status-approved-fg)]">
              Revised Version (V{comparison.new_document.version_number})
            </span>
            <span className="truncate text-[12px] text-[var(--text-muted)]">
              {comparison.new_document.filename}
            </span>
          </div>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-3.5 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
            {comparison.new_document.content}
          </pre>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Detected Changes ({comparison.changes.length})
          </h2>
          <StatusBadge status={comparison.status} />
        </div>

        {comparison.status === "completed" && comparison.changes.length === 0 && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-[13px] text-[var(--text-secondary)]">
            No factual differences were detected between these two versions.
          </div>
        )}

        <div className="space-y-3">
          {comparison.changes.map((change) => (
            <article
              key={change.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {change.field_name}
                  </h3>
                  <StatusBadge status={change.status} />
                  {change.is_inferred && <InferredBadge />}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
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

              <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3.5 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Suggested Action
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  {change.suggested_action}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
