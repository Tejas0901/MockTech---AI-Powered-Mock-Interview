import React from 'react'
import {
    Sparkles,
    Check,
    Rocket,
    BadgeCheck,
    BarChart3,
    FileText,
    Headphones,
    Zap,
} from 'lucide-react'

const currentPlan = [
    'Create unlimited mock interviews',
    'AI-generated, role-specific questions',
    'Unlimited retakes',
    'Instant per-answer feedback & ratings',
]

const upcoming = [
    { icon: FileText, title: 'AI Resume Review', desc: 'Get your resume scored and tailored to each role.' },
    { icon: BarChart3, title: 'Progress Analytics', desc: 'Track your ratings and improvement over time.' },
    { icon: Zap, title: 'Priority AI Models', desc: 'Faster responses with our most capable models.' },
    { icon: Headphones, title: 'Priority Support', desc: 'Get help from our team whenever you need it.' },
]

function Upgrade() {
    return (
        <div className='py-12'>
            {/* Header */}
            <div className='animate-fade-up mx-auto max-w-2xl text-center'>
                <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700'>
                    <Sparkles className='h-4 w-4' /> Membership
                </div>
                <h1 className='text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl'>
                    Premium is <span className='gradient-text'>coming soon</span>
                </h1>
                <p className='mt-4 text-gray-500'>
                    You&apos;re currently on the Free plan with unlimited mock interviews.
                    We&apos;re building powerful new features — stay tuned.
                </p>
            </div>

            <div className='mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2'>
                {/* Current plan */}
                <div className='animate-fade-up card-hover relative flex flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white p-8 shadow-sm'>
                    <div className='gradient-brand absolute inset-x-0 top-0 h-1' />
                    <div className='flex items-center justify-between'>
                        <h2 className='text-lg font-semibold text-gray-900'>Free</h2>
                        <span className='inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700'>
                            <BadgeCheck className='h-3.5 w-3.5' /> Active
                        </span>
                    </div>
                    <p className='mt-3'>
                        <strong className='text-4xl font-extrabold text-gray-900'>$0</strong>
                        <span className='text-sm font-medium text-gray-500'>/month</span>
                    </p>

                    <ul className='mt-6 flex-1 space-y-3'>
                        {currentPlan.map((item, index) => (
                            <li key={index} className='flex items-center gap-2.5'>
                                <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600'>
                                    <Check className='h-3 w-3' />
                                </span>
                                <span className='text-gray-600'>{item}</span>
                            </li>
                        ))}
                    </ul>

                    <div className='mt-8 rounded-xl border border-gray-100 bg-secondary/60 px-6 py-3 text-center text-sm font-semibold text-gray-500'>
                        Your current plan
                    </div>
                </div>

                {/* Premium — coming soon */}
                <div className='animate-fade-up delay-100 card-hover relative flex flex-col overflow-hidden rounded-3xl gradient-brand p-8 text-white shadow-brand-lg'>
                    <div className='pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl' />
                    <div className='flex items-center justify-between'>
                        <h2 className='text-lg font-semibold'>Premium</h2>
                        <span className='inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur'>
                            <Rocket className='h-3.5 w-3.5' /> Coming Soon
                        </span>
                    </div>
                    <p className='mt-3'>
                        <strong className='text-4xl font-extrabold'>—</strong>
                    </p>

                    <ul className='mt-6 flex-1 space-y-3'>
                        <li className='flex items-center gap-2.5'>
                            <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25'>
                                <Check className='h-3 w-3' />
                            </span>
                            <span className='text-white/90'>Everything in Free, plus more</span>
                        </li>
                        {upcoming.map((item, index) => (
                            <li key={index} className='flex items-center gap-2.5'>
                                <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25'>
                                    <Check className='h-3 w-3' />
                                </span>
                                <span className='text-white/90'>{item.title}</span>
                            </li>
                        ))}
                    </ul>

                    <button
                        disabled
                        className='mt-8 block cursor-not-allowed rounded-xl bg-white/90 px-8 py-3 text-center text-sm font-semibold text-brand-700'
                    >
                        Notify me when it launches
                    </button>
                </div>
            </div>

            {/* Upcoming features */}
            <div className='mx-auto mt-16 max-w-5xl'>
                <h3 className='animate-fade-up text-center text-sm font-semibold uppercase tracking-wider text-brand-600'>
                    What&apos;s on the roadmap
                </h3>
                <div className='mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4'>
                    {upcoming.map((item, index) => (
                        <div
                            key={index}
                            className='animate-fade-up card-hover rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm'
                            style={{ animationDelay: `${index * 90}ms` }}
                        >
                            <div className='gradient-brand mx-auto flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-brand'>
                                <item.icon className='h-6 w-6' />
                            </div>
                            <h4 className='mt-4 font-semibold text-gray-900'>{item.title}</h4>
                            <p className='mt-1 text-sm text-gray-500'>{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default Upgrade
