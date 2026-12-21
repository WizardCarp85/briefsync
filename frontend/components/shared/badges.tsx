import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";

const DEPT_STYLES: Record<string, string> = {
  Design: "border-indigo-500/20 bg-indigo-500/10 text-indigo-300",
  Marketing: "border-cyan-500/20 bg-cyan-500/10 text-cyan-300",
  Sales: "border-orange-500/20 bg-orange-500/10 text-orange-300",
};

export function DepartmentBadge({ department }: { department: string }) {
  const style =
    DEPT_STYLES[department] ||
    "border-white/[0.1] bg-white/[0.04] text-zinc-300";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style}`}
    >
      {department}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "approved" || status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        {status === "approved" ? "Approved" : "Completed"}
      </span>
    );
  }
  if (status === "rejected" || status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-medium text-red-400">
        <XCircle className="h-3 w-3" />
        {status === "rejected" ? "Rejected" : "Failed"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-400">
      <Clock className="h-3 w-3" />
      {status === "processing" ? "Processing" : "Pending Review"}
    </span>
  );
}

export function InferredBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-400">
      <AlertTriangle className="h-3 w-3" />
      AI Inferred
    </span>
  );
}
