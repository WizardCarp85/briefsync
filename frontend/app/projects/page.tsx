"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, FolderKanban, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { api } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import type { Project } from "@/types/project";

export default function ProjectsPage() {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    async function loadProjects() {
      try {
        const { data } = await api.get<Project[]>("/projects");
        if (active) {
          setProjects(data);
        }
      } catch {
        if (active) {
          setError("Unable to load projects.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadProjects();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="border-b border-[var(--border-subtle)] pb-5">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {user?.organisation.name} Workspace
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
            Projects
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Manage project briefs and revision history within your organisation.
          </p>
        </header>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading projects
          </div>
        ) : error ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
            <FolderKanban className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
              No projects found
            </p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Projects assigned to your organisation will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
                      {project.name}
                    </h2>
                    <ArrowRight className="mt-1 h-4 w-4 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] transition-colors" />
                  </div>
                  <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-[12px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    {project.document_count}{" "}
                    {project.document_count === 1 ? "version" : "versions"}
                  </span>
                  {project.latest_version !== null && (
                    <span className="rounded bg-[var(--brand-tint)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--brand-primary)]">
                      Latest: V{project.latest_version}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
