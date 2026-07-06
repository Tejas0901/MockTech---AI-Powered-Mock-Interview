"use client"
import { useUser } from '@clerk/nextjs'
import { Check, Sparkles } from 'lucide-react'
import React from 'react'

function PlanItemCard({ plan, highlighted = false }) {
  const { user } = useUser()

  return (
    <div
      className={`card-hover relative flex h-full flex-col overflow-hidden rounded-3xl p-8 ${
        highlighted
          ? 'gradient-brand text-white shadow-brand-lg'
          : 'border border-gray-100 bg-white text-gray-900 shadow-sm'
      }`}
    >
      {highlighted && (
        <>
          <div className='pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl' />
          <span className='mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur'>
            <Sparkles className='h-3.5 w-3.5' /> Most Popular
          </span>
        </>
      )}

      <div>
        <h2 className={`text-lg font-semibold ${highlighted ? 'text-white' : 'text-gray-900'}`}>
          {plan.name}
          <span className='sr-only'>Plan</span>
        </h2>

        <p className='mt-3'>
          <strong className='text-4xl font-extrabold'>{plan.cost}$</strong>
          <span className={`text-sm font-medium ${highlighted ? 'text-white/80' : 'text-gray-500'}`}>/month</span>
        </p>
      </div>

      <ul className='mt-6 flex-1 space-y-3'>
        {plan.offering.map((item, index) => (
          <li key={index} className='flex items-center gap-2.5'>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                highlighted ? 'bg-white/25 text-white' : 'bg-brand-100 text-brand-600'
              }`}
            >
              <Check className='h-3 w-3' />
            </span>
            <span className={highlighted ? 'text-white/90' : 'text-gray-600'}>{item.value}</span>
          </li>
        ))}
      </ul>

      <a
        href={plan.paymentLink + '?prefilled_email=' + user?.primaryEmailAddress?.emailAddress}
        target='_blank'
        className={`mt-8 block rounded-xl px-8 py-3 text-center text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
          highlighted
            ? 'bg-white text-brand-700 shadow-lg hover:shadow-xl'
            : 'gradient-brand text-white shadow-brand hover:brightness-110'
        }`}
      >
        Get Started
      </a>
    </div>
  )
}

export default PlanItemCard
