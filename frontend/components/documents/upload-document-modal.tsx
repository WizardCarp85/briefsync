"use client";

import { useRef, useState } from "react";
import axios from "axios";
import { AlertCircle, FileText, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { DocumentDetail } from "@/types/project";

const MAX_BYTES = 1024 * 1024;

type UploadDocumentModalProps = {
  projectId: string;
  projectName: string;
  open: boolean;
  onClose: () => void;
  onUploaded: (doc: DocumentDetail) => void;
};

export function UploadDocumentModal({
  projectId,
  projectName,
  open,
  onClose,
  onUploaded,
}: UploadDocumentModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!open) {
    return null;
  }

  function resetAndClose() {
    setFile(null);
    setError(null);
    onClose();
  }

  function handleFileSelect(selected: File | null) {
    setError(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith(".txt")) {
      setError("Only .txt files are supported.");
      setFile(null);
      return;
    }
    if (selected.size === 0) {
      setError("Selected file is empty.");
      setFile(null);
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError("File size must not exceed 1 MB.");
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Select a .txt brief file to upload.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const { data } = await api.post<DocumentDetail>(
        `/projects/${projectId}/documents`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      toast.success(`Uploaded V${data.version_number}: ${data.filename}`);
      onUploaded(data);
      resetAndClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Upload failed. Check the file and try again."
        );
      } else {
        setError("An unexpected error occurred during upload.");
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-[18px] font-semibold text-[var(--text-primary)]"
            >
              Upload Document
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              Add a new immutable TXT version to {projectName}.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-3 py-2.5 text-[13px] text-[var(--status-rejected-fg)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div
            onClick={() => inputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-recessed)] px-4 py-8 text-center hover:border-[var(--brand-primary)] transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
            />
            {file ? (
              <>
                <FileText className="h-8 w-8 text-[var(--brand-primary)]" />
                <p className="mt-2 text-[14px] font-medium text-[var(--text-primary)]">
                  {file.name}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  {(file.size / 1024).toFixed(2)} KB — click to replace
                </p>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-[var(--text-muted)]" />
                <p className="mt-2 text-[14px] font-medium text-[var(--text-primary)]">
                  Select a .txt brief file
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  UTF-8 plain text, maximum 1 MB
                </p>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={uploading}
              className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--brand-hover)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              {uploading ? "Uploading" : "Upload Version"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
