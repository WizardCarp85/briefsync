"use client";

import { FileText, Loader2, X } from "lucide-react";
import type { DocumentDetail } from "@/types/project";

type DocumentPreviewModalProps = {
  document: DocumentDetail | null;
  loading: boolean;
  open: boolean;
  onClose: () => void;
};

export function DocumentPreviewModal({
  document,
  loading,
  open,
  onClose,
}: DocumentPreviewModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
              <h2
                id="preview-modal-title"
                className="truncate text-[16px] font-semibold text-[var(--text-primary)]"
              >
                {document ? `V${document.version_number} — ${document.filename}` : "Document Preview"}
              </h2>
            </div>
            {document && (
              <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                Uploaded by {document.uploaded_by_name} on{" "}
                {new Date(document.created_at).toLocaleString()} ({document.character_count} chars)
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
              Loading document content
            </div>
          ) : document ? (
            <pre className="whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-4 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
              {document.content}
            </pre>
          ) : (
            <p className="text-[13px] text-[var(--text-muted)]">
              Document content unavailable.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
