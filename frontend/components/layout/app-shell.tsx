"use client";

import { useEffect, useState } from "react";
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
  Menu,
  X,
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
    label: "Approved Changes",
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
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <div className="flex items-center gap-2.5 min-w-0">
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
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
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
              onClick={() => setMobileOpen(false)}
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
    </>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-[var(--border-strong)] bg-[var(--bg-card)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/70 px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">
              {user.organisation.name} &middot; {ROLE_LABELS[user.role]}
            </span>
          </div>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Notifications</span>
          </Link>
        </header>

        <main className="min-w-0 flex-1 overflow-auto p-5 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
