"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useAuth } from "@/context/auth-context";

const ROLE_SUMMARIES = {
  designer:
    "Upload project brief versions, run AI comparisons, and inspect detected changes.",
  reviewer:
    "Inspect pending changes, verify document evidence, and approve or reject updates.",
  marketing:
    "View approved project changes and department notifications for your organisation.",
} as const;

export default function DashboardPage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="border-b border-[var(--border-subtle)] pb-5">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {user.organisation.name} Workspace
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            {ROLE_SUMMARIES[user.role]}
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Organisation
            </p>
            <p className="mt-2 text-[18px] font-semibold text-[var(--text-primary)]">
              {user.organisation.name}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Role
            </p>
            <p className="mt-2 text-[18px] font-semibold capitalize text-[var(--text-primary)]">
              {user.role}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Department
            </p>
            <p className="mt-2 text-[18px] font-semibold text-[var(--text-primary)]">
              {user.department}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Signed-in account
          </h2>
          <dl className="mt-3 grid gap-3 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-[var(--text-muted)]">Name</dt>
              <dd className="mt-0.5 text-[var(--text-primary)]">
                {user.full_name}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Email</dt>
              <dd className="mt-0.5 font-mono text-[var(--text-primary)]">
                {user.email}
              </dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--brand-primary)] hover:text-[var(--brand-hover)] transition-colors"
            >
              Open Projects
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
