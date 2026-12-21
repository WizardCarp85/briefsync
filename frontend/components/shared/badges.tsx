import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";

const DEPT_STYLES: Record<string, string> = {
  Design: "border-[#A78BFA]/30 bg-[#A78BFA]/10 text-[#A78BFA]",
  Marketing: "border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]",
  Sales: "border-[#FB923C]/30 bg-[#FB923C]/10 text-[#FB923C]",
};

export function DepartmentBadge({ department }: { department: string }) {
  const style =
    DEPT_STYLES[department] ||
    "border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--text-secondary)]";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${style}`}
    >
      {department}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "approved" || status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-approved-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-approved-fg)]">
        <CheckCircle2 className="h-3 w-3" />
        {status === "approved" ? "Approved" : "Completed"}
      </span>
    );
  }
  if (status === "rejected" || status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-rejected-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-rejected-fg)]">
        <XCircle className="h-3 w-3" />
        {status === "rejected" ? "Rejected" : "Failed"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-pending-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-pending-fg)]">
      <Clock className="h-3 w-3" />
      {status === "processing" ? "Processing" : "Pending Review"}
    </span>
  );
}

export function InferredBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-pending-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-pending-fg)]">
      <AlertTriangle className="h-3 w-3" />
      AI Inferred
    </span>
  );
}
