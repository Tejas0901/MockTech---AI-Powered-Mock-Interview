import { Lightbulb, Volume2 } from 'lucide-react'
import React from 'react'

function QuestionsSection({ mockInterviewQuestion = {}, activeQuestionIndex }) {

    const interviewQuestions = mockInterviewQuestion;
    const textToSpeach = (text) => {
        if ('speechSynthesis' in window) {
            const speech = new SpeechSynthesisUtterance(text);
            window.speechSynthesis.speak(speech)
        }
        else {
            alert('Sorry, Your browser does not support text to speech')
        }
    }

    return (
        <div className='animate-fade-up delay-100 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm'>
            {/* Question pills */}
            <div className='flex flex-wrap gap-2'>
                {!!interviewQuestions.length && interviewQuestions.map((question, index) => (
                    <span
                        key={index}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ${
                            activeQuestionIndex == index
                                ? 'gradient-brand text-white shadow-brand'
                                : 'bg-secondary text-gray-500'
                        }`}
                    >
                        Q{index + 1}
                    </span>
                ))}
            </div>

            {/* Active question */}
            <h2 className='mt-6 text-lg font-medium leading-relaxed text-gray-900 md:text-xl'>
                {interviewQuestions[activeQuestionIndex]?.question}
            </h2>

            <button
                onClick={() => textToSpeach(interviewQuestions[activeQuestionIndex]?.question)}
                className='mt-4 inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600 transition-all hover:bg-brand-100 active:scale-95'
            >
                <Volume2 className='h-4 w-4' /> Listen
            </button>

            {/* Note */}
            <div className='mt-8 rounded-xl border border-brand-100 bg-brand-50/60 p-4'>
                <h2 className='flex items-center gap-2 font-semibold text-brand-600'>
                    <Lightbulb className='h-5 w-5' />
                    Note:
                </h2>
                <p className='mt-1.5 text-sm text-brand-700/80'>{process.env.NEXT_PUBLIC_QUESTION_NOTE}</p>
            </div>
        </div>
    )
}

export default QuestionsSection
