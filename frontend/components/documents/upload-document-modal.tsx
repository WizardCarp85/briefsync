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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="animate-fade-in-up w-full max-w-md rounded-lg border border-white/[0.1] bg-gradient-to-b from-[#161924] to-[#0F1118] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-[18px] font-semibold text-zinc-50"
            >
              Upload Document
            </h2>
            <p className="mt-0.5 text-[13px] text-zinc-400">
              Add a new immutable TXT version to {projectName}.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-md border border-red-500/25 bg-red-500/[0.08] px-3.5 py-2.5 text-[13px] text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div
            onClick={() => inputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.14] bg-white/[0.02] px-4 py-9 text-center transition-all duration-200 hover:border-blue-500/40 hover:bg-blue-500/[0.03]"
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
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-blue-500/25 bg-blue-500/10">
                  <FileText className="h-5 w-5 text-blue-400" />
                </div>
                <p className="mt-3 text-[14px] font-medium text-zinc-100">
                  {file.name}
                </p>
                <p className="mt-0.5 font-mono text-[12px] text-zinc-500">
                  {(file.size / 1024).toFixed(2)} KB — click to replace
                </p>
              </>
            ) : (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.1] bg-white/[0.04]">
                  <Upload className="h-5 w-5 text-zinc-400" />
                </div>
                <p className="mt-3 text-[14px] font-medium text-zinc-100">
                  Select a .txt brief file
                </p>
                <p className="mt-0.5 text-[12px] text-zinc-500">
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
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="btn-primary"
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
