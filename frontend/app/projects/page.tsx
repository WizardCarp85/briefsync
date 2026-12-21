"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, FolderKanban, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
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
        <PageHeader
          eyebrow={`${user?.organisation.name} Workspace`}
          title="Projects"
          description="Manage project briefs and revision history within your organisation."
        />

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading projects
          </div>
        ) : error ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Projects assigned to your organisation will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="obsidian-card-interactive group flex flex-col justify-between p-6 hover:border-blue-500/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-[18px] font-semibold tracking-tight text-zinc-50">
                      {project.name}
                    </h2>
                    <ArrowRight className="mt-1 h-4 w-4 text-zinc-500 transition-all duration-200 group-hover:translate-x-1 group-hover:text-blue-400" />
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-white/[0.06] pt-3.5 text-[12px] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-zinc-500" />
                    {project.document_count}{" "}
                    {project.document_count === 1 ? "version" : "versions"}
                  </span>
                  {project.latest_version !== null && (
                    <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-300">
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
