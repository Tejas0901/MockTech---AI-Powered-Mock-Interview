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
    <div className="animate-fade-up delay-100 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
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
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ${
                isActive
                  ? "gradient-brand text-white shadow-brand"
                  : isAnswered
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "bg-secondary text-gray-500 hover:bg-brand-50 hover:text-brand-600"
              }`}
            >
              {isAnswered && <Check className="h-3.5 w-3.5" />}
              Q{index + 1}
            </button>
          );
        })}
      </div>

      {/* Active question */}
      <h2 className="mt-6 text-lg font-medium leading-relaxed text-gray-900 md:text-xl">
        {activeQuestion?.question}
      </h2>

      {activeQuestion?.groundedIn && (
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50/70 px-3 py-1 text-xs font-medium text-brand-700">
          <BookOpen className="h-3.5 w-3.5" />
          Grounded in: {activeQuestion.groundedIn}
        </div>
      )}

      <button
        type="button"
        onClick={() => speakQuestion(activeQuestion?.question)}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600 transition-all hover:bg-brand-100 active:scale-95"
      >
        <Volume2 className="h-4 w-4" /> Listen
      </button>

      {/* Note */}
      <div className="mt-8 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
        <h2 className="flex items-center gap-2 font-semibold text-brand-600">
          <Lightbulb className="h-5 w-5" />
          Note:
        </h2>
        <p className="mt-1.5 text-sm text-brand-700/80">
          {process.env.NEXT_PUBLIC_QUESTION_NOTE}
        </p>
      </div>
    </div>
  );
}

export default QuestionsSection;
