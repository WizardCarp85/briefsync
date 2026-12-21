"use client";

import { useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
  const [confirmRetryOpen, setConfirmRetryOpen] = useState(false);

  return (
    <div className="space-y-6">
      {comparison.status === "failed" && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-red-500/25 bg-red-500/[0.08] px-5 py-4"
        >
          <div className="flex items-start gap-2.5 text-[13px] text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div>
              <p className="font-semibold text-red-200">AI comparison failed</p>
              <p className="mt-0.5 text-red-300/90">
                {comparison.error_message ||
                  "The AI provider returned an error. Uploaded documents remain preserved."}
              </p>
            </div>
          </div>

          {canRetry && (
            <button
              type="button"
              onClick={() => setConfirmRetryOpen(true)}
              disabled={retrying}
              className="btn-secondary border-red-500/30 hover:border-red-500/50 hover:bg-red-500/10"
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
        <div className="obsidian-card p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-red-400">
              Previous Version (V{comparison.old_document.version_number})
            </span>
            <span className="truncate font-mono text-[12px] text-zinc-500">
              {comparison.old_document.filename}
            </span>
          </div>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-md border border-white/[0.07] bg-[#0A0C12] p-4 font-mono text-[13px] leading-relaxed text-zinc-200">
            {comparison.old_document.content}
          </pre>
        </div>

        <div className="obsidian-card p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
            <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
              Revised Version (V{comparison.new_document.version_number})
            </span>
            <span className="truncate font-mono text-[12px] text-zinc-500">
              {comparison.new_document.filename}
            </span>
          </div>
          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded-md border border-white/[0.07] bg-[#0A0C12] p-4 font-mono text-[13px] leading-relaxed text-zinc-200">
            {comparison.new_document.content}
          </pre>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-zinc-50">
            Detected Changes ({comparison.changes.length})
          </h2>
          <StatusBadge status={comparison.status} />
        </div>

        {comparison.status === "completed" &&
          comparison.changes.length === 0 && (
            <div className="obsidian-card p-8 text-center text-[13px] text-zinc-400">
              No factual differences were detected between these two versions.
            </div>
          )}

        <div className="space-y-3">
          {comparison.changes.map((change) => (
            <article key={change.id} className="obsidian-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-zinc-50">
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

              <div className="mt-4 rounded-md border border-white/[0.06] bg-[#0A0C12] px-4 py-3">
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Suggested Action
                </p>
                <p className="mt-1 text-[13px] text-zinc-300">
                  {change.suggested_action}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmRetryOpen}
        title="Retry AI comparison?"
        description="This will re-run Gemini change detection for these two document versions. Existing uploaded documents will not be modified."
        confirmLabel="Retry Comparison"
        tone="primary"
        icon="retry"
        loading={retrying}
        onCancel={() => setConfirmRetryOpen(false)}
        onConfirm={() => {
          setConfirmRetryOpen(false);
          onRetry();
        }}
      />
    </div>
  );
}
