"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createInterview,
  fetchDocuments,
  uploadDocumentFile,
  type KnowledgeDocumentItem,
} from "@/lib/api/interviews";

function AddNewInterview() {
  const [openDialog, setOpenDialog] = useState(false);
  const [jobPosition, setJobPosition] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobExperience, setJobExperience] = useState("");
  const [resumeText, setResumeText] = useState("");

  const [availableDocs, setAvailableDocs] = useState<KnowledgeDocumentItem[]>(
    []
  );
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!openDialog) return;
    let cancelled = false;
    fetchDocuments()
      .then((res) => {
        if (cancelled) return;
        const personalDocs = (res.documents ?? []).filter((d) => !d.isGlobal);
        setAvailableDocs(personalDocs);
      })
      .catch(() => {
        // Non-blocking: user can still create interview without saved docs.
      });
    return () => {
      cancelled = true;
    };
  }, [openDialog]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (loading || uploadingResume) return;
    setOpenDialog(nextOpen);
  };

  const toggleDocSelection = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId]
    );
  };

  const handleQuickResumeUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append("docType", "resume");
      formData.append("file", file);
      const { document } = await uploadDocumentFile(formData);

      setAvailableDocs((prev) =>
        prev.some((d) => d.docId === document.docId) ? prev : [document, ...prev]
      );
      setSelectedDocIds((prev) =>
        prev.includes(document.docId) ? prev : [...prev, document.docId]
      );
      toast.success(`Indexed & attached "${document.title}"`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload resume"
      );
    } finally {
      setUploadingResume(false);
      event.target.value = "";
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedRole = jobPosition.trim();
    const trimmedDesc = jobDesc.trim();
    const years = Number(jobExperience);

    if (trimmedRole.length < 2) {
      toast.error("Please enter a valid job role or position.");
      return;
    }
    if (trimmedDesc.length < 5) {
      toast.error("Please describe the job stack or requirements.");
      return;
    }
    if (!Number.isInteger(years) || years < 0 || years > 60) {
      toast.error("Years of experience must be a whole number between 0 and 60.");
      return;
    }

    setLoading(true);
    try {
      const response = await createInterview({
        jobPosition: trimmedRole,
        jobDesc: trimmedDesc,
        jobExperience: years,
        documentIds: selectedDocIds.length > 0 ? selectedDocIds : undefined,
        resumeText: resumeText.trim().length >= 20 ? resumeText.trim() : undefined,
      });

      setOpenDialog(false);
      setJobPosition("");
      setJobDesc("");
      setJobExperience("");
      setResumeText("");
      setSelectedDocIds([]);
      router.push(`/dashboard/interview/${response.mockId}`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Couldn't generate the interview. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full">
      <button
        type="button"
        className="card-hover glow-ring group flex h-full min-h-[180px] w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-brand-300/80 bg-white p-8 text-center shadow-sm transition-all hover:border-brand-500 hover:bg-brand-50/40"
        onClick={() => setOpenDialog(true)}
      >
        <div className="gradient-brand flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90">
          <Plus className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900 group-hover:text-brand-700">
            Add New Interview
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Role-specific + optional Resume RAG
          </p>
        </div>
      </button>

      <Dialog open={openDialog} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              Tell us about your <span className="gradient-text">interview</span>
            </DialogTitle>
            <DialogDescription className="text-gray-500">
              Add your target role details and optionally ground the interview in
              your resume or knowledge base documents via Hybrid RAG.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit}>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Job Role / Job Position
                </label>
                <Input
                  value={jobPosition}
                  placeholder="Ex. AI Engineer / Full Stack Developer"
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={loading}
                  onChange={(event) => setJobPosition(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Job Description / Tech Stack
                </label>
                <Textarea
                  value={jobDesc}
                  placeholder="Ex. Next.js, TypeScript, PostgreSQL, pgvector RAG, LLM evals"
                  minLength={5}
                  maxLength={4000}
                  required
                  disabled={loading}
                  onChange={(event) => setJobDesc(event.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Years of Experience
                </label>
                <Input
                  value={jobExperience}
                  placeholder="Ex. 1"
                  type="number"
                  min={0}
                  max={60}
                  step={1}
                  required
                  disabled={loading}
                  onChange={(event) => setJobExperience(event.target.value)}
                />
              </div>

              {/* RAG Grounding Section */}
              <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
                    <Sparkles className="h-3.5 w-3.5" /> RAG Grounding
                    (Optional)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                    {uploadingResume ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileUp className="h-3.5 w-3.5" />
                    )}
                    {uploadingResume ? "Indexing..." : "Upload Resume PDF"}
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                      className="hidden"
                      disabled={loading || uploadingResume}
                      onChange={handleQuickResumeUpload}
                    />
                  </label>
                </div>

                {availableDocs.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1.5 text-xs text-gray-500">
                      Attach indexed documents from your Knowledge Base:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {availableDocs.map((doc) => {
                        const checked = selectedDocIds.includes(doc.docId);
                        return (
                          <button
                            key={doc.docId}
                            type="button"
                            onClick={() => toggleDocSelection(doc.docId)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                              checked
                                ? "border-brand-500 bg-brand-600 text-white"
                                : "border-gray-200 bg-white text-gray-700 hover:border-brand-300"
                            }`}
                          >
                            {doc.title} ({doc.chunkCount})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-3">
                  <Textarea
                    rows={3}
                    value={resumeText}
                    disabled={loading}
                    onChange={(event) => setResumeText(event.target.value)}
                    placeholder="Or paste key resume highlights/projects here to personalize questions..."
                    className="bg-white text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-4">
              <Button
                type="button"
                variant="ghost"
                disabled={loading || uploadingResume}
                onClick={() => setOpenDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading || uploadingResume}>
                {loading ? (
                  <>
                    <LoaderCircle className="animate-spin" /> Generating with
                    RAG...
                  </>
                ) : (
                  "Start Interview"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AddNewInterview;
