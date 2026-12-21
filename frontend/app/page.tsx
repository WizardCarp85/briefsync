"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { checkBackendHealth } from "@/lib/api";

type HealthState =
  | { status: "checking" }
  | { status: "healthy"; application: string }
  | { status: "unreachable" };

function BriefSyncLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="16"
        height="20"
        rx="3"
        fill="#172554"
        stroke="#3B82F6"
        strokeWidth="1.75"
      />
      <rect
        x="12"
        y="8"
        width="16"
        height="20"
        rx="3"
        fill="#0B0F17"
        stroke="#3B82F6"
        strokeWidth="1.75"
      />
      <path
        d="M16 14H24M16 18H24M16 22H21"
        stroke="#3B82F6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HomePage() {
  const [health, setHealth] = useState<HealthState>({ status: "checking" });

  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((data) => {
        if (active) {
          setHealth({
            status: "healthy",
            application: data.application,
          });
        }
      })
      .catch(() => {
        if (active) {
          setHealth({ status: "unreachable" });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-app)] px-6 py-12">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8">
        <div className="flex items-center gap-3">
          <BriefSyncLogo />
          <div>
            <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              BriefSync
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Project changes, in sync.
            </p>
          </div>
        </div>

        <p className="mt-6 text-[14px] leading-relaxed text-[var(--text-secondary)]">
          Multi-tenant project change management for real estate design teams.
          Upload revised project briefs, review AI-detected changes, and notify
          affected departments.
        </p>

        <div className="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              API Status
            </span>
            {health.status === "checking" && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--status-pending-bg)] px-2 py-0.5 text-[12px] font-medium text-[var(--status-pending-fg)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking
              </span>
            )}
            {health.status === "healthy" && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--status-approved-bg)] px-2 py-0.5 text-[12px] font-medium text-[var(--status-approved-fg)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected ({health.application})
              </span>
            )}
            {health.status === "unreachable" && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--status-rejected-bg)] px-2 py-0.5 text-[12px] font-medium text-[var(--status-rejected-fg)]">
                <XCircle className="h-3.5 w-3.5" />
                Backend Offline
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-5 text-[12px] text-[var(--text-muted)]">
          <span>Foundation v0.1.0</span>
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--brand-primary)] hover:text-[var(--brand-hover)] transition-colors"
          >
            API Docs
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </main>
  );
}
