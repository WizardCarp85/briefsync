"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DepartmentBadge } from "@/components/shared/badges";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { NotificationItem } from "@/types/review";

const DEPARTMENTS = ["", "Design", "Marketing", "Sales"] as const;

export default function NotificationsPage() {
  const { user, isAuthenticated } = useAuth();
  const [department, setDepartment] = useState<string>("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    async function load() {
      try {
        const { data } = await api.get<NotificationItem[]>("/notifications", {
          params: department ? { department } : undefined,
        });
        if (active) {
          setNotifications(data);
          setError(null);
        }
      } catch {
        if (active) {
          setError("Unable to load notifications.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, department]);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {user?.organisation.name} Alerts
            </p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
              Notifications
            </h1>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              Department-specific alerts issued after approved project changes.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DEPARTMENTS.map((dept) => {
              const active = department === dept;
              return (
                <button
                  key={dept || "all"}
                  type="button"
                  onClick={() => setDepartment(dept)}
                  className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--brand-primary)] bg-[var(--brand-tint)] text-[var(--brand-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {dept || "All"}
                </button>
              );
            })}
          </div>
        </header>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading notifications
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
              No notifications yet
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Alerts appear here automatically when a Reviewer approves a change.
            </p>
          </section>
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <DepartmentBadge department={item.department} />
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {item.project_name}
                    </span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)]">
                    {item.message}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2 text-[12px]">
                  <span className="text-[var(--text-muted)]">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                  <Link
                    href={`/changes#change-${item.change_id}`}
                    className="inline-flex items-center gap-1 font-medium text-[var(--brand-primary)] hover:text-[var(--brand-hover)] transition-colors"
                  >
                    View change
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
