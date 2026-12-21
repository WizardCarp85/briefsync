"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ClipboardCheck,
  FolderKanban,
  GitCompareArrows,
  LayoutDashboard,
  Loader2,
  LogOut,
} from "lucide-react";
import { BriefSyncLogo } from "@/components/shared/logo";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["designer", "reviewer", "marketing"],
  },
  {
    label: "Projects",
    href: "/projects",
    icon: FolderKanban,
    roles: ["designer", "reviewer", "marketing"],
  },
  {
    label: "Reviews",
    href: "/reviews",
    icon: ClipboardCheck,
    roles: ["reviewer"],
  },
  {
    label: "Changes",
    href: "/changes",
    icon: GitCompareArrows,
    roles: ["designer", "reviewer", "marketing"],
  },
  {
    label: "Notifications",
    href: "/notifications",
    icon: Bell,
    roles: ["designer", "reviewer", "marketing"],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  designer: "Designer",
  reviewer: "Reviewer",
  marketing: "Marketing",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)]">
        <div className="flex items-center gap-2.5 text-[14px] text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
          Verifying session
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[var(--border-subtle)] px-5">
          <BriefSyncLogo size={26} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              BriefSync
            </p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {user.organisation.name}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors",
                  active
                    ? "bg-[var(--brand-tint)] text-[var(--brand-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <div className="mb-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[12px] text-[var(--text-muted)]">
              <Building2 className="h-3.5 w-3.5" />
              <span className="truncate">{user.organisation.name}</span>
            </div>
            <p className="mt-1 truncate text-[13px] font-medium text-[var(--text-primary)]">
              {user.full_name}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="inline-flex rounded-md bg-[var(--brand-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand-primary)]">
                {ROLE_LABELS[user.role]}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {user.department}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-auto p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
