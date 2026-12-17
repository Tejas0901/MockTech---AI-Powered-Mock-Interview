"use client";

import React from "react";
import { BookOpen, Check, Lightbulb, Volume2 } from "lucide-react";
import { toast } from "sonner";
import type { InterviewQuestionItem } from "@/lib/api/interviews";

interface QuestionsSectionProps {
  questions: InterviewQuestionItem[];
  activeQuestionIndex: number;
  answeredIndices: Set<number>;
  onSelectQuestion: (index: number) => void;
}

function QuestionsSection({
  questions,
  activeQuestionIndex,
  answeredIndices,
  onSelectQuestion,
}: QuestionsSectionProps) {
  const speakQuestion = (text?: string) => {
    if (!text) return;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(speech);
    } else {
      toast.error("Your browser does not support text-to-speech.");
    }
  };

  const activeQuestion = questions[activeQuestionIndex];

  return (
    <div className="animate-fade-up delay-100 flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div>
        {/* Question pills */}
        <div className="flex flex-wrap gap-2">
          {questions.map((item, index) => {
            const isActive = activeQuestionIndex === index;
            const isAnswered = answeredIndices.has(index);
            return (
              <button
                key={item.index}
                type="button"
                onClick={() => onSelectQuestion(index)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? "gradient-brand text-white shadow-brand"
                    : isAnswered
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-600"
                }`}
              >
                {isAnswered && <Check className="h-3.5 w-3.5" />}
                Q{index + 1}
              </button>
            );
          })}
        </div>

        {/* Active question */}
        <div className="mt-6">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
            Question {activeQuestionIndex + 1}
          </span>
          <h2 className="mt-1.5 text-lg font-semibold leading-relaxed text-slate-900 md:text-xl">
            {activeQuestion?.question}
          </h2>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => speakQuestion(activeQuestion?.question)}
            className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700 transition-all hover:bg-brand-100 active:scale-95"
          >
            <Volume2 className="h-4 w-4" /> Listen
          </button>

          {activeQuestion?.groundedIn && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
              <BookOpen className="h-3.5 w-3.5 text-brand-600" />
              Grounded in: {activeQuestion.groundedIn}
            </span>
          )}
        </div>
      </div>

      {/* Note */}
      <div className="mt-8 rounded-xl border border-brand-100 bg-brand-50/50 p-4">
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700">
          <Lightbulb className="h-4 w-4" />
          Session Tip
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Click <strong>Record Audio</strong> to transcribe with AI (or type
          directly), then hit <strong>Save &amp; Evaluate</strong>. Answer any{" "}
          <strong>Adaptive Follow-Up Probe</strong> to boost your depth score.
        </p>
      </div>
    </div>
  );
}

export default QuestionsSection;
