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
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading project
          </div>
        ) : error || !project ? (
          <div className="rounded-xl border border-[var(--status-rejected-fg)]/30 bg-[var(--status-rejected-bg)] px-4 py-3 text-[13px] text-[var(--status-rejected-fg)]">
            {error || "Project not found."}
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Project Overview
                </p>
                <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--text-primary)]">
                  {project.name}
                </h1>
                <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                  {project.description || "No project description provided."}
                </p>
              </div>

              {canUpload && (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  Upload Document
                </button>
              )}
            </header>

            {!canViewDocuments ? (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
                <Lock className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                <h2 className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
                  Revision history restricted
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Unapproved project brief drafts and document history are visible
                  only to Designers and Reviewers. Approved updates appear under
                  Changes and Notifications.
                </p>
              </section>
            ) : (
              <>
                <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                    <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                      Document History
                    </h2>
                    <span className="text-[12px] text-[var(--text-muted)]">
                      {documents.length}{" "}
                      {documents.length === 1 ? "version" : "versions"}
                    </span>
                  </div>

                  {documents.length === 0 ? (
                    <div className="p-10 text-center">
                      <FileText className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
                      <p className="mt-3 text-[14px] font-medium text-[var(--text-primary)]">
                        No documents uploaded yet
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                        {canUpload
                          ? "Upload a .txt project brief to create Version 1."
                          : "A Designer must upload the initial project brief."}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[13px]">
                        <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[12px] uppercase tracking-wider text-[var(--text-muted)]">
                          <tr>
                            <th className="px-5 py-3 font-medium">Version</th>
                            <th className="px-5 py-3 font-medium">Filename</th>
                            <th className="px-5 py-3 font-medium">Uploaded By</th>
                            <th className="px-5 py-3 font-medium">Date</th>
                            <th className="px-5 py-3 text-right font-medium">
                              Preview
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {documents.map((doc) => (
                            <tr
                              key={doc.id}
                              className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                            >
                              <td className="px-5 py-3">
                                <span className="inline-flex rounded-md bg-[var(--brand-tint)] px-2 py-0.5 font-mono text-[12px] font-medium text-[var(--brand-primary)]">
                                  V{doc.version_number}
                                </span>
                              </td>
                              <td className="px-5 py-3 font-medium text-[var(--text-primary)]">
                                {doc.filename}
                              </td>
                              <td className="px-5 py-3 text-[var(--text-secondary)]">
                                {doc.uploaded_by_name}
                              </td>
                              <td className="px-5 py-3 text-[var(--text-secondary)]">
                                {new Date(doc.created_at).toLocaleString()}
                              </td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handlePreview(doc.id)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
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
                  <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
                    <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                      Compare Versions
                    </h2>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                      Select an earlier baseline and a revised brief version to
                      run AI change detection.
                    </p>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="old-version"
                          className="block text-[12px] font-medium text-[var(--text-secondary)]"
                        >
                          Select previous version
                        </label>
                        <select
                          id="old-version"
                          value={oldVersionId}
                          onChange={(e) => setOldVersionId(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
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
                          className="block text-[12px] font-medium text-[var(--text-secondary)]"
                        >
                          Select revised version
                        </label>
                        <select
                          id="new-version"
                          value={newVersionId}
                          onChange={(e) => setNewVersionId(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                        >
                          {documents.map((doc) => (
                            <option key={doc.id} value={doc.id}>
                              V{doc.version_number} — {doc.filename}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => void handleCompareClick()}
                        disabled={comparing}
                        className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--brand-hover)] disabled:opacity-60 transition-colors cursor-pointer"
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
                  <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                      <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                        Comparison History
                      </h2>
                      <span className="text-[12px] text-[var(--text-muted)]">
                        {comparisons.length}{" "}
                        {comparisons.length === 1 ? "run" : "runs"}
                      </span>
                    </div>
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {comparisons.map((comp) => (
                        <Link
                          key={comp.id}
                          href={`/projects/${project.id}/comparisons/${comp.id}`}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--bg-elevated)]/60 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-[13px] font-medium text-[var(--text-primary)]">
                              V{comp.old_version_number} vs V
                              {comp.new_version_number}
                            </span>
                            <StatusBadge status={comp.status} />
                            <span className="text-[12px] text-[var(--text-muted)]">
                              {comp.change_count}{" "}
                              {comp.change_count === 1 ? "change" : "changes"}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[12px] text-[var(--text-secondary)]">
                            <span>
                              {new Date(comp.created_at).toLocaleString()}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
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
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)]">
          <div className="flex items-center gap-2 text-[14px] text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
            Loading project
          </div>
        </div>
      }
    >
      <ProjectDetailContent />
    </Suspense>
  );
}
