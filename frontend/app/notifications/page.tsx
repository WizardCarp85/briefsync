"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { DepartmentBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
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
        <PageHeader
          eyebrow={`${user?.organisation.name} Alerts`}
          title="Notifications"
          description="Department-specific alerts issued after approved project changes."
          action={
            <div
              role="tablist"
              aria-label="Filter notifications by department"
              className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0A0C12] p-1"
            >
              {DEPARTMENTS.map((dept) => {
                const active = department === dept;
                return (
                  <button
                    key={dept || "all"}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDepartment(dept)}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all duration-200 cursor-pointer ${
                      active
                        ? "bg-blue-500/[0.16] text-white border border-blue-500/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                    }`}
                  >
                    {dept || "All"}
                  </button>
                );
              })}
            </div>
          }
        />

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading notifications
          </div>
        ) : error ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Alerts appear here automatically when a Reviewer approves a change."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <article
                key={item.id}
                className="obsidian-card-interactive group flex flex-wrap items-start justify-between gap-4 p-5 hover:border-blue-500/25"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.65)]"
                    />
                    <DepartmentBadge department={item.department} />
                    <span className="text-[12px] text-zinc-500">
                      {item.project_name}
                    </span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-zinc-50">
                    {item.title}
                  </h2>
                  <p className="text-[13px] leading-relaxed text-zinc-400">
                    {item.message}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2.5 text-[12px]">
                  <span className="font-mono text-[11px] text-zinc-500">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                  <Link
                    href={`/changes#change-${item.change_id}`}
                    className="inline-flex items-center gap-1 font-medium text-blue-400 transition-colors hover:text-blue-300"
                  >
                    View change
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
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
