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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="animate-fade-in-up flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-white/[0.1] bg-gradient-to-b from-[#161924] to-[#0F1118] shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-blue-400" />
              <h2
                id="preview-modal-title"
                className="truncate text-[16px] font-semibold text-zinc-50"
              >
                {document
                  ? `V${document.version_number} — ${document.filename}`
                  : "Document Preview"}
              </h2>
            </div>
            {document && (
              <p className="mt-1 text-[12px] text-zinc-400">
                Uploaded by {document.uploaded_by_name} on{" "}
                {new Date(document.created_at).toLocaleString()} (
                {document.character_count} chars)
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[14px] text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              Loading document content
            </div>
          ) : document ? (
            <pre className="whitespace-pre-wrap rounded-md border border-white/[0.08] bg-[#0A0C12] p-4 font-mono text-[13px] leading-relaxed text-zinc-100">
              {document.content}
            </pre>
          ) : (
            <p className="text-[13px] text-zinc-500">
              Document content unavailable.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
