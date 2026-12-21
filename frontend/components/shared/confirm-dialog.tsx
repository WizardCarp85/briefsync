"use client";

import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogOut, RefreshCw, X } from "lucide-react";

type ConfirmTone = "danger" | "success" | "primary";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  icon?: "logout" | "reject" | "approve" | "retry";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const TONE_STYLES: Record<ConfirmTone, { iconWrap: string; button: string }> = {
  danger: {
    iconWrap: "border-red-500/25 bg-red-500/10 text-red-400",
    button:
      "inline-flex items-center justify-center gap-2 rounded-md border border-red-500/30 bg-red-500/15 px-4 py-2 text-[13px] font-medium text-red-300 transition-all duration-200 hover:border-red-500/50 hover:bg-red-500/25 active:scale-[0.98] disabled:opacity-50 cursor-pointer",
  },
  success: {
    iconWrap: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
    button:
      "inline-flex items-center justify-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-[13px] font-medium text-emerald-300 transition-all duration-200 hover:border-emerald-500/50 hover:bg-emerald-500/25 active:scale-[0.98] disabled:opacity-50 cursor-pointer",
  },
  primary: {
    iconWrap: "border-blue-500/25 bg-blue-500/10 text-blue-400",
    button: "btn-primary",
  },
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  icon = "reject",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open || loading) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) {
    return null;
  }

  const styles = TONE_STYLES[tone];
  const Icon =
    icon === "logout"
      ? LogOut
      : icon === "approve"
        ? CheckCircle2
        : icon === "retry"
          ? RefreshCw
          : AlertTriangle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="animate-fade-in-up w-full max-w-md rounded-lg border border-white/[0.1] bg-gradient-to-b from-[#161924] to-[#0F1118] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${styles.iconWrap}`}
          >
            <Icon className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="confirm-dialog-title"
              className="text-[16px] font-semibold text-zinc-50"
            >
              {title}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
              {description}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close confirmation"
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={styles.button}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
