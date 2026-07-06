import React from 'react'
import AddNewInterview from './_components/AddNewInterview'
import InterviewList from './_components/InterviewList'
import { Sparkles } from 'lucide-react'

function Dashboard() {
  return (
    <div className="py-10">
      <div className="animate-fade-up flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs font-medium text-brand-700">
          <Sparkles className="h-3.5 w-3.5" />
          AI Mock Interview Studio
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">
          Dashboard
        </h1>
        <p className="text-gray-500">
          Create and start your AI-powered mockup interview.
        </p>
      </div>

      <div className="animate-fade-up delay-100 my-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        <AddNewInterview />
      </div>

      {/* Previous Interview List */}
      <InterviewList />
    </div>
  )
}

export default Dashboard
