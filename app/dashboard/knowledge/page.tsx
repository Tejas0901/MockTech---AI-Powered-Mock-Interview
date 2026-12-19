"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Database,
  FileText,
  FileUp,
  Globe,
  LoaderCircle,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createTextDocument,
  deleteDocument,
  fetchCurrentUser,
  fetchDocuments,
  searchKnowledgeBase,
  uploadDocumentFile,
  type HybridSearchResultItem,
  type KnowledgeDocType,
  type KnowledgeDocumentItem,
  type UserRole,
} from "@/lib/api/interviews";

const DOC_TYPE_LABELS: Record<KnowledgeDocType, string> = {
  resume: "Resume",
  job_description: "Job Description",
  prep_doc: "Prep / Tech Doc",
};

const DOC_TYPE_STYLES: Record<KnowledgeDocType, string> = {
  resume: "bg-sky-100 text-sky-700",
  job_description: "bg-amber-100 text-amber-700",
  prep_doc: "bg-violet-100 text-violet-700",
};

const MATCH_BADGE_STYLES: Record<
  HybridSearchResultItem["matchedBy"],
  string
> = {
  hybrid: "bg-emerald-100 text-emerald-700",
  vector: "bg-brand-100 text-brand-700",
  keyword: "bg-amber-100 text-amber-700",
};

function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<KnowledgeDocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [userRole, setUserRole] = useState<UserRole>("user");

  const [mode, setMode] = useState<"file" | "text">("file");
  const [docType, setDocType] = useState<KnowledgeDocType>("resume");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [publishGlobal, setPublishGlobal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<HybridSearchResultItem[]>(
    []
  );
  const [lastEmbeddingModel, setLastEmbeddingModel] = useState<string | null>(
    null
  );
  const [hasSearched, setHasSearched] = useState(false);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const data = await fetchDocuments();
      setDocuments(data.documents ?? []);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load knowledge documents"
      );
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
    fetchCurrentUser()
      .then((res) => setUserRole(res.user.role))
      .catch(() => {});
  }, [loadDocuments]);

  const isAdmin = userRole === "admin";

  const handleIngest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);
    try {
      let response;
      if (mode === "file") {
        if (!selectedFile) {
          toast.error("Please select a .pdf, .txt, or .md file.");
          setUploading(false);
          return;
        }
        const formData = new FormData();
        formData.append("docType", docType);
        if (title.trim()) formData.append("title", title.trim());
        if (isAdmin && publishGlobal) formData.append("isGlobal", "true");
        formData.append("file", selectedFile);
        response = await uploadDocumentFile(formData);
      } else {
        if (title.trim().length < 2) {
          toast.error("Please provide a document title.");
          setUploading(false);
          return;
        }
        if (content.trim().length < 20) {
          toast.error("Document content must be at least 20 characters.");
          setUploading(false);
          return;
        }
        response = await createTextDocument({
          docType,
          title: title.trim(),
          content: content.trim(),
          isGlobal: isAdmin && publishGlobal,
        });
      }

      if (response.deduplicated) {
        toast.info("Identical document already indexed — reused existing chunks.");
      } else {
        toast.success(
          `Indexed "${response.document.title}" (${response.document.chunkCount} chunks)`
        );
      }

      setTitle("");
      setContent("");
      setPublishGlobal(false);
      setSelectedFile(null);
      await loadDocuments();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to index document"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: string, docTitle: string) => {
    try {
      await deleteDocument(docId);
      setDocuments((prev) => prev.filter((doc) => doc.docId !== docId));
      toast.success(`Removed "${docTitle}"`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete document"
      );
    }
  };

  const runSearchQuery = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) {
      toast.error("Enter at least 2 characters to search.");
      return;
    }

    setSearching(true);
    setHasSearched(true);
    try {
      const data = await searchKnowledgeBase({ query: trimmed, topK: 6 });
      setSearchResults(data.results ?? []);
      setLastEmbeddingModel(data.embeddingModel ?? null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Hybrid RAG search failed"
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runSearchQuery(searchQuery);
  };

  const userDocs = documents.filter((d) => !d.isGlobal);
  const globalDocs = documents.filter((d) => d.isGlobal);

  return (
    <div className="py-10">
      <div className="animate-fade-up flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs font-medium text-brand-700">
          <Database className="h-3.5 w-3.5" /> Hybrid RAG · pgvector + Postgres FTS
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">
          Knowledge <span className="gradient-text">Base</span>
        </h1>
        <p className="max-w-2xl text-gray-500">
          Upload your resume PDF, full job descriptions, and engineering prep
          notes. MockTech chunks, embeds, and indexes them for citation-grounded
          interview questions and answer evaluation.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Upload / Index panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <FileUp className="h-5 w-5 text-brand-600" /> Add Document to RAG
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
              <button
                type="button"
                onClick={() => setMode("file")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  mode === "file"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                Upload PDF / TXT / MD
              </button>
              <button
                type="button"
                onClick={() => setMode("text")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  mode === "text"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                Paste Text
              </button>
            </div>

            <form onSubmit={handleIngest} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Document Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    ["resume", "job_description", "prep_doc"] as KnowledgeDocType[]
                  ).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDocType(t)}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-all ${
                        docType === t
                          ? "border-brand-500 bg-brand-50 text-brand-700"
                          : "border-gray-200 bg-white text-gray-600 hover:border-brand-200"
                      }`}
                    >
                      {DOC_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Title {mode === "file" ? "(optional)" : ""}
                </label>
                <Input
                  value={title}
                  disabled={uploading}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Tejas Resume — Full Stack / AI"
                />
              </div>

              {mode === "file" ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    File (.pdf, .txt, .md · max 5 MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                    disabled={uploading}
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] ?? null)
                    }
                    className="block w-full rounded-xl border border-dashed border-brand-200 bg-brand-50/30 p-3 text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-200"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Document Content
                  </label>
                  <Textarea
                    rows={6}
                    value={content}
                    disabled={uploading}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Paste your resume, target job description, or architecture prep notes..."
                  />
                </div>
              )}

              {isAdmin && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-brand-200/80 bg-brand-50/60 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={publishGlobal}
                    disabled={uploading}
                    onChange={(e) => setPublishGlobal(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    <strong className="block font-semibold text-brand-800">
                      Publish to Global Knowledge Base (Admin)
                    </strong>
                    Make this reference guide available to all MockTech users.
                  </span>
                </label>
              )}

              <Button type="submit" disabled={uploading} className="w-full">
                {uploading ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" /> Chunking
                    & Embedding...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Index Document
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Hybrid Search Sandbox + Indexed Docs */}
        <div className="space-y-6 lg:col-span-7">
          {/* Live Hybrid RRF Search */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <Search className="h-5 w-5 text-brand-600" /> Hybrid Search
                Inspector (RRF)
              </h2>
              {lastEmbeddingModel && (
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-gray-500">
                  {lastEmbeddingModel}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Combines dense cosine similarity (<code>pgvector</code>) + sparse
              keyword ranking (<code>ts_rank_cd</code>) via Reciprocal Rank
              Fusion.
            </p>

            <form onSubmit={handleSearch} className="mt-4 flex gap-2">
              <Input
                value={searchQuery}
                disabled={searching}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Try: cache stampede, pgvector HNSW, STAR metrics, or a skill from your resume..."
              />
              <Button type="submit" disabled={searching}>
                {searching ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  "Search"
                )}
              </Button>
            </form>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Try:
              </span>
              {[
                "cache stampede",
                "pgvector HNSW",
                "STAR metrics",
                "prompt injection",
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={searching}
                  onClick={() => {
                    setSearchQuery(example);
                    runSearchQuery(example);
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  {example}
                </button>
              ))}
            </div>

            {hasSearched && !searching && (
              <div className="mt-4 space-y-3">
                {searchResults.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-gray-500">
                    No matching chunks found. Try another keyword or index more
                    documents.
                  </p>
                ) : (
                  searchResults.map((hit) => (
                    <div
                      key={hit.chunkId}
                      className="rounded-xl border border-gray-100 bg-secondary/40 p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900">
                          {hit.docTitle}
                          {hit.sectionTitle ? ` · ${hit.sectionTitle}` : ""}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${MATCH_BADGE_STYLES[hit.matchedBy]}`}
                          >
                            {hit.matchedBy}
                          </span>
                          <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] text-gray-500">
                            RRF {hit.rrfScore.toFixed(4)}
                            {hit.denseRank ? ` · v#${hit.denseRank}` : ""}
                            {hit.lexicalRank ? ` · k#${hit.lexicalRank}` : ""}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 leading-relaxed text-gray-600">
                        {hit.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Indexed Documents */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <BookOpen className="h-5 w-5 text-brand-600" /> Indexed Documents
            </h2>

            {loadingDocs ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-shimmer rounded-xl"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Your Uploaded Documents ({userDocs.length})
                  </h3>
                  {userDocs.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-gray-500">
                      No personal documents uploaded yet. Upload your resume PDF
                      or a job description on the left.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {userDocs.map((doc) => (
                        <div
                          key={doc.docId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <FileText className="h-5 w-5 shrink-0 text-brand-600" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-gray-900">
                                {doc.title}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${DOC_TYPE_STYLES[doc.docType]}`}
                                >
                                  {DOC_TYPE_LABELS[doc.docType]}
                                </span>
                                <span>{doc.chunkCount} chunks</span>
                                <span>
                                  {Math.round(doc.rawTextLength / 100) / 10}k
                                  chars
                                </span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDelete(doc.docId, doc.title)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete document"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Built-in Engineering Prep Knowledge ({globalDocs.length})
                  </h3>
                  <div className="space-y-2">
                    {globalDocs.map((doc) => (
                      <div
                        key={doc.docId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-secondary/40 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Globe className="h-5 w-5 shrink-0 text-brand-500" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {doc.title}
                            </p>
                            <p className="text-xs text-gray-400">
                              Global · {doc.chunkCount} chunks indexed
                            </p>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(doc.docId, doc.title)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete global document (Admin)"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default KnowledgeBasePage;
