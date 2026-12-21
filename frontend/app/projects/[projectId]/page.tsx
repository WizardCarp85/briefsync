"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  FileText,
  GitCompareArrows,
  Loader2,
  Lock,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { DocumentPreviewModal } from "@/components/documents/document-preview-modal";
import { UploadDocumentModal } from "@/components/documents/upload-document-modal";
import { StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import type { ComparisonDetail, ComparisonListItem } from "@/types/comparison";
import type { DocumentDetail, DocumentItem, Project } from "@/types/project";

function ProjectDetailContent() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params?.projectId;
  const { user, isAuthenticated } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentDetail | null>(null);

  const [oldVersionId, setOldVersionId] = useState("");
  const [newVersionId, setNewVersionId] = useState("");
  const [comparing, setComparing] = useState(false);

  const canViewDocuments =
    user?.role === "designer" || user?.role === "reviewer";
  const canUpload = user?.role === "designer";

  const refreshProjectData = useCallback(async () => {
    if (!projectId || !user) {
      return;
    }

    try {
      const { data: proj } = await api.get<Project>(`/projects/${projectId}`);
      setProject(proj);

      if (user.role === "designer" || user.role === "reviewer") {
        const [{ data: docs }, { data: comps }] = await Promise.all([
          api.get<DocumentItem[]>(`/projects/${projectId}/documents`),
          api.get<ComparisonListItem[]>(`/projects/${projectId}/comparisons`),
        ]);
        setDocuments(docs);
        setComparisons(comps);
        if (docs.length >= 2) {
          setNewVersionId(docs[0].id);
          setOldVersionId(docs[1].id);
        } else if (docs.length === 1) {
          setNewVersionId(docs[0].id);
          setOldVersionId(docs[0].id);
        }
      }
      setError(null);
    } catch {
      setError("Project not found or you do not have access.");
    } finally {
      setLoading(false);
    }
  }, [projectId, user]);

  useEffect(() => {
    if (!isAuthenticated || !user || !projectId) {
      return;
    }

    let active = true;
    async function load() {
      try {
        const { data: proj } = await api.get<Project>(`/projects/${projectId}`);
        if (!active) return;
        setProject(proj);

        if (user?.role === "designer" || user?.role === "reviewer") {
          const [{ data: docs }, { data: comps }] = await Promise.all([
            api.get<DocumentItem[]>(`/projects/${projectId}/documents`),
            api.get<ComparisonListItem[]>(`/projects/${projectId}/comparisons`),
          ]);
          if (!active) return;
          setDocuments(docs);
          setComparisons(comps);
          if (docs.length >= 2) {
            setNewVersionId(docs[0].id);
            setOldVersionId(docs[1].id);
          } else if (docs.length === 1) {
            setNewVersionId(docs[0].id);
            setOldVersionId(docs[0].id);
          }
        }
        if (active) {
          setError(null);
        }
      } catch {
        if (active) {
          setError("Project not found or you do not have access.");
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
  }, [isAuthenticated, user, projectId]);

  async function handlePreview(documentId: string) {
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewDoc(null);
    try {
      const { data } = await api.get<DocumentDetail>(`/documents/${documentId}`);
      setPreviewDoc(data);
    } catch {
      toast.error("Unable to load document content.");
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleCompareClick() {
    if (!projectId) {
      return;
    }
    if (!oldVersionId || !newVersionId) {
      toast.error("Select both previous and revised versions.");
      return;
    }
    if (oldVersionId === newVersionId) {
      toast.error("Select two different versions to compare.");
      return;
    }

    setComparing(true);
    try {
      const { data } = await api.post<ComparisonDetail>(
        `/projects/${projectId}/comparisons`,
        {
          old_document_id: oldVersionId,
          new_document_id: newVersionId,
        }
      );
      if (data.status === "completed") {
        toast.success(
          `Comparison complete: ${data.changes.length} changes detected.`
        );
      } else {
        toast.error("Comparison failed. You can retry on the comparison page.");
      }
      router.push(`/projects/${projectId}/comparisons/${data.id}`);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        toast.error(
          typeof detail === "string"
            ? detail
            : "Unable to run AI comparison."
        );
      } else {
        toast.error("Unable to run AI comparison.");
      }
    } finally {
      setComparing(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/projects"
          className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          Back to Projects
        </Link>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading project
          </div>
        ) : error || !project ? (
          <div className="rounded-md border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-300">
            {error || "Project not found."}
          </div>
        ) : (
          <>
            <PageHeader
              eyebrow="Project Overview"
              title={project.name}
              description={
                project.description || "No project description provided."
              }
              action={
                canUpload ? (
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="btn-primary"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Document
                  </button>
                ) : undefined
              }
            />

            {!canViewDocuments ? (
              <EmptyState
                icon={Lock}
                title="Revision history restricted"
                description="Unapproved project brief drafts and document history are visible only to Designers and Reviewers. Approved updates appear under Approved Changes and Notifications."
              />
            ) : (
              <>
                <section className="obsidian-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                    <h2 className="text-[16px] font-semibold text-zinc-50">
                      Document History
                    </h2>
                    <span className="font-mono text-[12px] text-zinc-500">
                      {documents.length}{" "}
                      {documents.length === 1 ? "version" : "versions"}
                    </span>
                  </div>

                  {documents.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={FileText}
                        title="No documents uploaded yet"
                        description={
                          canUpload
                            ? "Upload a .txt project brief to create Version 1."
                            : "A Designer must upload the initial project brief."
                        }
                      />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[13px]">
                        <thead className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                          <tr>
                            <th className="px-5 py-3 font-medium">Version</th>
                            <th className="px-5 py-3 font-medium">Filename</th>
                            <th className="px-5 py-3 font-medium">
                              Uploaded By
                            </th>
                            <th className="px-5 py-3 font-medium">Date</th>
                            <th className="px-5 py-3 text-right font-medium">
                              Preview
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {documents.map((doc) => (
                            <tr
                              key={doc.id}
                              className="transition-colors duration-150 hover:bg-white/[0.025]"
                            >
                              <td className="px-5 py-3.5">
                                <span className="inline-flex rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-300">
                                  V{doc.version_number}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 font-medium text-zinc-100">
                                {doc.filename}
                              </td>
                              <td className="px-5 py-3.5 text-zinc-400">
                                {doc.uploaded_by_name}
                              </td>
                              <td className="px-5 py-3.5 text-zinc-400">
                                {new Date(doc.created_at).toLocaleString()}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handlePreview(doc.id)}
                                  className="btn-secondary px-3 py-1.5 text-[12px]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {canUpload && documents.length >= 2 && (
                  <section className="obsidian-card p-6">
                    <h2 className="text-[16px] font-semibold text-zinc-50">
                      Compare Versions
                    </h2>
                    <p className="mt-1 text-[13px] text-zinc-400">
                      Select an earlier baseline and a revised brief version to
                      run AI change detection.
                    </p>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="old-version"
                          className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500"
                        >
                          Select previous version
                        </label>
                        <select
                          id="old-version"
                          value={oldVersionId}
                          onChange={(e) => setOldVersionId(e.target.value)}
                          className="input-obsidian text-[13px]"
                        >
                          {documents.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              V{doc.version_number} — {doc.filename}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="new-version"
                          className="block text-[11px] font-medium uppercase tracking-wider text-zinc-500"
                        >
                          Select revised version
                        </label>
                        <select
                          id="new-version"
                          value={newVersionId}
                          onChange={(e) => setNewVersionId(e.target.value)}
                          className="input-obsidian text-[13px]"
                        >
                          {documents.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              V{doc.version_number} — {doc.filename}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => void handleCompareClick()}
                        disabled={comparing}
                        className="btn-primary"
                      >
                        {comparing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <GitCompareArrows className="h-4 w-4" />
                        )}
                        {comparing
                          ? "Comparing with Gemini AI"
                          : "Compare Versions"}
                      </button>
                    </div>
                  </section>
                )}

                {comparisons.length > 0 && (
                  <section className="obsidian-card overflow-hidden">
                    <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                      <h2 className="text-[16px] font-semibold text-zinc-50">
                        Comparison History
                      </h2>
                      <span className="font-mono text-[12px] text-zinc-500">
                        {comparisons.length}{" "}
                        {comparisons.length === 1 ? "run" : "runs"}
                      </span>
                    </div>
                    <div className="divide-y divide-white/[0.05]">
                      {comparisons.map((comp) => (
                        <Link
                          key={comp.id}
                          href={`/projects/${project.id}/comparisons/${comp.id}`}
                          className="group flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-white/[0.025]"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-[13px] font-medium text-zinc-100">
                              V{comp.old_version_number} vs V
                              {comp.new_version_number}
                            </span>
                            <StatusBadge status={comp.status} />
                            <span className="text-[12px] text-zinc-500">
                              {comp.change_count}{" "}
                              {comp.change_count === 1 ? "change" : "changes"}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[12px] text-zinc-400">
                            <span>
                              {new Date(comp.created_at).toLocaleString()}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-blue-400" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            <UploadDocumentModal
              projectId={project.id}
              projectName={project.name}
              open={uploadOpen}
              onClose={() => setUploadOpen(false)}
              onUploaded={() => {
                void refreshProjectData();
              }}
            />

            <DocumentPreviewModal
              document={previewDoc}
              loading={previewLoading}
              open={previewOpen}
              onClose={() => setPreviewOpen(false)}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090A0F]">
          <div className="flex items-center gap-2 text-[14px] text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            Loading project
          </div>
        </div>
      }
    >
      <ProjectDetailContent />
    </Suspense>
  );
}
