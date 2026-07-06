import React from 'react'

import planData from '@/utils/planData'
import PlanItemCard from './_components/PlanItemCard'
import { Sparkles } from 'lucide-react'

function Upgrade() {
    return (
        <div className='py-12'>
            <div className='animate-fade-up mx-auto max-w-2xl text-center'>
                <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700'>
                    <Sparkles className='h-4 w-4' /> Pricing
                </div>
                <h1 className='text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl'>
                    Upgrade your <span className='gradient-text'>practice</span>
                </h1>
                <p className='mt-4 text-gray-500'>
                    Upgrade to a monthly plan to access unlimited mock interviews.
                </p>
            </div>

            <div className='mx-auto mt-12 max-w-3xl px-4'>
                <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 sm:items-stretch'>
                    {planData.map((plan, index) => (
                        <div
                            key={index}
                            className='animate-fade-up'
                            style={{ animationDelay: `${index * 120}ms` }}
                        >
                            <PlanItemCard plan={plan} highlighted={index === planData.length - 1} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default Upgrade
