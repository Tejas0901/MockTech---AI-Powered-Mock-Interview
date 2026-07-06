"use client"
import React, { useMemo, useState } from 'react'
import { practiceQuestions, questionCategories } from '@/utils/practiceQuestions'
import {
    Sparkles,
    Search,
    Volume2,
    ChevronDown,
    Lightbulb,
    FileQuestion,
} from 'lucide-react'

const categoryStyles = {
    Behavioral: 'bg-pink-100 text-pink-700',
    JavaScript: 'bg-amber-100 text-amber-700',
    React: 'bg-sky-100 text-sky-700',
    Backend: 'bg-emerald-100 text-emerald-700',
    'System Design': 'bg-violet-100 text-violet-700',
}

function QuestionCard({ item, index }) {
    const [open, setOpen] = useState(false)

    const speak = (e) => {
        e.stopPropagation()
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel()
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(item.question))
        } else {
            alert('Sorry, your browser does not support text to speech')
        }
    }

    return (
        <div
            className='animate-fade-up card-hover overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm'
            style={{ animationDelay: `${Math.min(index, 10) * 50}ms` }}
        >
            <div
                role='button'
                tabIndex={0}
                onClick={() => setOpen((v) => !v)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpen((v) => !v)}
                className='flex w-full cursor-pointer items-center gap-4 p-5 text-left'
            >
                <span
                    className={`hidden shrink-0 rounded-full px-3 py-1 text-xs font-semibold sm:inline-block ${
                        categoryStyles[item.category] || 'bg-brand-100 text-brand-700'
                    }`}
                >
                    {item.category}
                </span>
                <span className='flex-1 font-semibold text-gray-900'>{item.question}</span>
                <button
                    type='button'
                    onClick={speak}
                    className='hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-200 bg-brand-50 text-brand-600 transition-all hover:bg-brand-100 active:scale-95 sm:flex'
                    title='Listen'
                >
                    <Volume2 className='h-4 w-4' />
                </button>
                <ChevronDown
                    className={`h-5 w-5 shrink-0 text-gray-400 transition-transform duration-300 ${
                        open ? 'rotate-180' : ''
                    }`}
                />
            </div>

            {open && (
                <div className='animate-fade-in border-t border-gray-100 bg-brand-50/40 p-5'>
                    <h4 className='flex items-center gap-2 text-sm font-semibold text-brand-600'>
                        <Lightbulb className='h-4 w-4' /> Sample answer
                    </h4>
                    <p className='mt-2 text-sm leading-relaxed text-gray-600'>{item.answer}</p>
                </div>
            )}
        </div>
    )
}

function Questions() {
    const [active, setActive] = useState('All')
    const [query, setQuery] = useState('')

    const filtered = useMemo(() => {
        return practiceQuestions.filter((q) => {
            const matchesCategory = active === 'All' || q.category === active
            const matchesQuery =
                !query.trim() ||
                q.question.toLowerCase().includes(query.toLowerCase()) ||
                q.answer.toLowerCase().includes(query.toLowerCase())
            return matchesCategory && matchesQuery
        })
    }, [active, query])

    const tabs = ['All', ...questionCategories]

    return (
        <div className='py-12'>
            {/* Header */}
            <div className='animate-fade-up mx-auto max-w-2xl text-center'>
                <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700'>
                    <Sparkles className='h-4 w-4' /> Practice Bank
                </div>
                <h1 className='text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl'>
                    Practice <span className='gradient-text'>Questions</span>
                </h1>
                <p className='mt-4 text-gray-500'>
                    Browse common interview questions with sample answers. Tap a card to reveal the
                    answer, or hit the speaker to hear it.
                </p>
            </div>

            {/* Search */}
            <div className='animate-fade-up delay-100 mx-auto mt-8 max-w-xl'>
                <div className='relative'>
                    <Search className='pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400' />
                    <input
                        type='text'
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder='Search questions...'
                        className='w-full rounded-xl border border-gray-200 bg-white/80 py-3 pl-12 pr-4 text-sm shadow-sm outline-none backdrop-blur transition-all focus:border-brand-400 focus:ring-2 focus:ring-brand-200'
                    />
                </div>
            </div>

            {/* Category tabs */}
            <div className='animate-fade-up delay-200 mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-2'>
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActive(tab)}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                            active === tab
                                ? 'gradient-brand text-white shadow-brand'
                                : 'border border-gray-200 bg-white text-gray-600 hover:border-brand-300 hover:text-brand-600'
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Results */}
            <div className='mx-auto mt-8 max-w-3xl'>
                <p className='mb-3 text-sm text-gray-400'>
                    {filtered.length} question{filtered.length !== 1 ? 's' : ''}
                </p>

                {filtered.length > 0 ? (
                    <div className='space-y-3'>
                        {filtered.map((item, index) => (
                            <QuestionCard key={`${item.category}-${item.question}`} item={item} index={index} />
                        ))}
                    </div>
                ) : (
                    <div className='flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-gray-200 bg-white/60 py-16 text-center'>
                        <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-gray-400'>
                            <FileQuestion className='h-7 w-7' />
                        </div>
                        <p className='font-medium text-gray-500'>No questions match your search.</p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Questions
