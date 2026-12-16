"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus } from "lucide-react";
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
import { createInterview } from "@/lib/api/interviews";

function AddNewInterview() {
  const [openDialog, setOpenDialog] = useState(false);
  const [jobPosition, setJobPosition] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobExperience, setJobExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleOpenChange = (nextOpen: boolean) => {
    if (loading) return;
    setOpenDialog(nextOpen);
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
      });

      setOpenDialog(false);
      setJobPosition("");
      setJobDesc("");
      setJobExperience("");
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
        className="card-hover glow-ring group flex h-full min-h-[150px] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 bg-white/70 p-10 backdrop-blur transition-all hover:border-brand-400 hover:bg-brand-50/50"
        onClick={() => setOpenDialog(true)}
      >
        <div className="gradient-brand flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90">
          <Plus className="h-6 w-6" />
        </div>
        <h2 className="text-base font-semibold text-gray-700 group-hover:text-brand-600">
          Add New Interview
        </h2>
      </button>

      <Dialog open={openDialog} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              Tell us about your <span className="gradient-text">interview</span>
            </DialogTitle>
            <DialogDescription className="text-gray-500">
              Add details about your job position, description, and years of
              experience.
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
                  placeholder="Ex. Full Stack Developer"
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={loading}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                    setJobPosition(event.target.value)
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Job Description / Tech Stack (In Short)
                </label>
                <Textarea
                  value={jobDesc}
                  placeholder="Ex. React, Next.js, Node.js, PostgreSQL, RAG pipelines"
                  minLength={5}
                  maxLength={4000}
                  required
                  disabled={loading}
                  onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setJobDesc(event.target.value)
                  }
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
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                    setJobExperience(event.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-4">
              <Button
                type="button"
                variant="ghost"
                disabled={loading}
                onClick={() => setOpenDialog(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <LoaderCircle className="animate-spin" /> Generating from AI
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
