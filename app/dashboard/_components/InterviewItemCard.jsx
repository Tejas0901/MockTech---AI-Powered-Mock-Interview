import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { Briefcase, Calendar, MessageSquareText, Play } from 'lucide-react'
import React from 'react'

function InterviewItemCard({ interview }) {
  const router = useRouter()

  const onStart = () => {
    router.push('/dashboard/interview/' + interview?.mockId)
  }

  const onFeedbackPress = () => {
    router.push('/dashboard/interview/' + interview.mockId + '/feedback')
  }

  return (
    <div className='card-hover glow-ring group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5'>
      {/* accent bar */}
      <div className='gradient-brand absolute inset-x-0 top-0 h-1' />

      <div className='flex items-start gap-3'>
        <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600 transition-transform duration-300 group-hover:scale-110'>
          <Briefcase className='h-5 w-5' />
        </div>
        <div className='min-w-0'>
          <h2 className='truncate text-lg font-bold text-gray-900'>{interview?.jobPosition}</h2>
          <p className='text-sm text-gray-500'>{interview?.jobExperience} Years of Experience</p>
        </div>
      </div>

      <div className='mt-3 flex items-center gap-1.5 text-xs text-gray-400'>
        <Calendar className='h-3.5 w-3.5' />
        Created At: {interview.createdAt}
      </div>

      <div className='mt-4 flex gap-3'>
        <Button size='sm' variant='outline' className='w-full' onClick={onFeedbackPress}>
          <MessageSquareText className='h-4 w-4' /> Feedback
        </Button>
        <Button size='sm' className='w-full' onClick={onStart}>
          <Play className='h-4 w-4' /> Start
        </Button>
      </div>
    </div>
  )
}

export default InterviewItemCard
