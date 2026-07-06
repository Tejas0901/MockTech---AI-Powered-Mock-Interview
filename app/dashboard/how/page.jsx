import React from 'react'
import Link from 'next/link'
import {
    Sparkles,
    BrainCircuit,
    Video,
    LineChart,
    Mic,
    BadgeCheck,
    Lightbulb,
    ArrowRight,
} from 'lucide-react'

const steps = [
    {
        icon: BrainCircuit,
        title: 'Describe the role',
        desc: 'Click "Add New Interview" on your dashboard and tell us the job position, tech stack, and your years of experience. Our AI instantly crafts a tailored set of questions.',
    },
    {
        icon: Video,
        title: 'Take the mock interview',
        desc: 'Enable your webcam and microphone, then answer each role-specific question out loud — just like a real interview. Your speech is transcribed automatically.',
    },
    {
        icon: LineChart,
        title: 'Get instant feedback',
        desc: 'After each answer you receive a rating and clear, actionable notes. Review the full breakdown on the feedback page and retake anytime to improve.',
    },
]

const tips = [
    { icon: Mic, title: 'Speak clearly', desc: 'Answer out loud in a quiet room so the transcription stays accurate.' },
    { icon: Lightbulb, title: 'Use the hint', desc: 'Tap "Listen" to hear the question, and check the note for guidance.' },
    { icon: BadgeCheck, title: 'Review & retake', desc: 'Study the correct answers, then retake the interview to boost your score.' },
]

const faqs = [
    {
        q: 'Do I need to install anything?',
        a: 'No. MockTech runs entirely in your browser. You only need to allow camera and microphone access to record your answers.',
    },
    {
        q: 'How are the questions generated?',
        a: 'We use Google Gemini to generate questions tailored to the exact job role, tech stack, and experience level you provide.',
    },
    {
        q: 'Is my answer graded automatically?',
        a: 'Yes. Each answer is compared against an ideal response and scored, with feedback highlighting areas to improve.',
    },
    {
        q: 'Can I retake an interview?',
        a: 'Absolutely — retakes are unlimited on the Free plan. Practice as many times as you like.',
    },
]

function HowItWorks() {
    return (
        <div className='py-12'>
            {/* Header */}
            <div className='animate-fade-up mx-auto max-w-2xl text-center'>
                <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700'>
                    <Sparkles className='h-4 w-4' /> How it works
                </div>
                <h1 className='text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl'>
                    Ace your interview in <span className='gradient-text'>3 simple steps</span>
                </h1>
                <p className='mt-4 text-gray-500'>
                    From zero to interview-ready in minutes. Here&apos;s exactly how MockTech works.
                </p>
            </div>

            {/* Steps */}
            <div className='mt-14 grid grid-cols-1 gap-6 md:grid-cols-3'>
                {steps.map((step, i) => (
                    <div
                        key={step.title}
                        className='animate-fade-up glow-ring card-hover group relative rounded-2xl border border-gray-100 bg-white p-8 shadow-sm'
                        style={{ animationDelay: `${i * 100}ms` }}
                    >
                        <div className='gradient-brand flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3'>
                            <step.icon className='h-7 w-7' />
                        </div>
                        <div className='mt-6 flex items-center gap-2'>
                            <span className='text-sm font-bold text-brand-500'>0{i + 1}</span>
                            <span className='h-px flex-1 bg-gradient-to-r from-brand-200 to-transparent' />
                        </div>
                        <h3 className='mt-3 text-xl font-bold text-gray-900'>{step.title}</h3>
                        <p className='mt-2 text-sm leading-relaxed text-gray-500'>{step.desc}</p>
                    </div>
                ))}
            </div>

            {/* Tips */}
            <div className='mx-auto mt-16 max-w-5xl'>
                <h3 className='animate-fade-up text-center text-sm font-semibold uppercase tracking-wider text-brand-600'>
                    Tips for the best results
                </h3>
                <div className='mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3'>
                    {tips.map((tip, i) => (
                        <div
                            key={tip.title}
                            className='animate-fade-up card-hover flex items-start gap-4 rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-brand-50/40 p-6'
                            style={{ animationDelay: `${i * 90}ms` }}
                        >
                            <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600'>
                                <tip.icon className='h-5 w-5' />
                            </div>
                            <div>
                                <h4 className='font-semibold text-gray-900'>{tip.title}</h4>
                                <p className='mt-1 text-sm text-gray-500'>{tip.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* FAQ */}
            <div className='mx-auto mt-16 max-w-3xl'>
                <h3 className='animate-fade-up text-center text-2xl font-bold tracking-tight text-gray-900'>
                    Frequently asked questions
                </h3>
                <div className='mt-6 space-y-3'>
                    {faqs.map((faq, i) => (
                        <div
                            key={i}
                            className='animate-fade-up rounded-2xl border border-gray-100 bg-white p-5 shadow-sm'
                            style={{ animationDelay: `${i * 70}ms` }}
                        >
                            <h4 className='font-semibold text-gray-900'>{faq.q}</h4>
                            <p className='mt-1.5 text-sm leading-relaxed text-gray-500'>{faq.a}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* CTA */}
            <div className='animate-fade-up mx-auto mt-16 max-w-4xl'>
                <div className='gradient-brand animate-gradient relative overflow-hidden rounded-3xl px-8 py-12 text-center shadow-brand-lg'>
                    <div className='pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl' />
                    <h2 className='text-2xl font-bold text-white sm:text-3xl'>Ready to start practicing?</h2>
                    <p className='mx-auto mt-3 max-w-lg text-white/80'>
                        Create your first AI mock interview and get instant feedback.
                    </p>
                    <Link href='/dashboard' className='mt-6 inline-block'>
                        <button className='group inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-brand-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl'>
                            Go to Dashboard
                            <ArrowRight className='h-5 w-5 transition-transform group-hover:translate-x-1' />
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default HowItWorks
