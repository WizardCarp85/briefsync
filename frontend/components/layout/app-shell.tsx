"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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

function getBreadcrumbLabel(pathname: string): string {
  if (pathname.includes("/comparisons/")) return "AI Comparison";
  if (pathname.startsWith("/projects/")) return "Project Details";
  if (pathname.startsWith("/projects")) return "Projects";
  if (pathname.startsWith("/reviews")) return "Reviews";
  if (pathname.startsWith("/changes")) return "Approved Changes";
  if (pathname.startsWith("/notifications")) return "Notifications";
  return "Dashboard";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090A0F]">
        <div className="flex items-center gap-2.5 text-[14px] text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
          Verifying session
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const currentPageLabel = getBreadcrumbLabel(pathname);

  const sidebarContent = (
    <>
      <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 min-w-0 transition-opacity hover:opacity-90"
        >
          <BriefSyncLogo size={28} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-tight text-zinc-50">
              BriefSync
            </p>
            <p className="truncate text-[11px] uppercase tracking-wider text-zinc-500">
              {user.organisation.name}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-100 lg:hidden transition-all duration-200 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 p-3.5" aria-label="Main navigation">
        <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-widest text-zinc-600">
          Workspace
        </p>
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
                "relative flex items-center gap-3 rounded-md px-3.5 py-2.5 text-[14px] font-medium transition-all duration-200 ease-out",
                active
                  ? "border border-blue-500/20 bg-blue-500/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.65)]"
                />
              )}
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  active ? "text-blue-400" : "text-zinc-500"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3.5">
        <div className="rounded-lg border border-white/[0.08] bg-gradient-to-b from-[#151822] to-[#10121A] p-3.5 shadow-[inset_0_1px_0_rgba(96,165,250,0.18),0_10px_28px_rgba(0,0,0,0.45)]">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1E293B] to-[#0F172A] text-[12px] font-semibold text-blue-200 ring-1 ring-white/15">
                {getInitials(user.full_name)}
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#12151E]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-zinc-50">
                {user.full_name}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="inline-flex rounded-full border border-blue-500/25 bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
              <p className="mt-1.5 truncate font-mono text-[11px] text-zinc-500">
                {user.email}
              </p>
            </div>
          </div>

          <div className="my-3 border-t border-white/[0.06]" />

          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-white/[0.03] px-3 py-2 text-[13px] font-medium text-zinc-300 transition-all duration-200 ease-out hover:bg-red-500/10 hover:text-red-300 active:scale-[0.98] cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-red-400/80" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden text-zinc-50">
      <aside className="hidden h-full w-64 shrink-0 flex-col overflow-hidden border-r border-white/[0.06] bg-gradient-to-b from-[#0D0F16] to-[#08090D] lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col overflow-hidden border-r border-white/[0.08] bg-gradient-to-b from-[#0D0F16] to-[#08090D]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#090A0F]/80 px-4 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 lg:hidden transition-all duration-200 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-[13px]"
            >
              <span className="truncate text-zinc-500">
                {user.organisation.name} Workspace
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
              <span className="truncate font-medium text-zinc-100">
                {currentPageLabel}
              </span>
            </nav>
          </div>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-zinc-300 transition-all duration-200 ease-out hover:border-white/[0.15] hover:bg-white/[0.07] hover:text-white"
          >
            <Bell className="h-3.5 w-3.5 text-blue-400" />
            <span className="hidden sm:inline">Notifications</span>
          </Link>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto p-5 lg:p-8">
          <div className="mx-auto max-w-6xl animate-fade-in-up">{children}</div>
        </main>
      </div>

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Sign out of BriefSync?"
        description={`You will be signed out of ${user.organisation.name} (${user.email}) and redirected to the login screen.`}
        confirmLabel="Sign out"
        tone="danger"
        icon="logout"
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={() => {
          setConfirmLogoutOpen(false);
          logout();
        }}
      />
    </div>
  );
}
