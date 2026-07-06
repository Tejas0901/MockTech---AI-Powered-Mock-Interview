"use client"
import { db } from '@/utils/db'
import { UserAnswer } from '@/utils/schema'
import { eq } from 'drizzle-orm'
import React, { useEffect, useState } from 'react'
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
  } from "@/components/ui/collapsible"
import { ChevronsUpDown, Star, Trophy, CheckCircle2, MessageSquareText, User, Home, FileSearch } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'


function Feedback({params}) {

    const [feedbackList,setFeedbackList]=useState([]);
    const router=useRouter();
    useEffect(()=>{
        GetFeedback();
    },[])
    const GetFeedback=async()=>{
        const result=await db.select()
        .from(UserAnswer)
        .where(eq(UserAnswer.mockIdRef,params.interviewId))
        .orderBy(UserAnswer.id);

        console.log(result);
        setFeedbackList(result);
    }

    const averageRating = feedbackList?.length
        ? (
            feedbackList.reduce((sum, item) => sum + (parseFloat(item.rating) || 0), 0) /
            feedbackList.length
          ).toFixed(1)
        : 0;

  return (
    <div className='mx-auto max-w-4xl py-10'>

        {feedbackList?.length==0?
        <div className='flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-gray-200 bg-white/60 py-20 text-center'>
            <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-gray-400'>
              <FileSearch className='h-8 w-8' />
            </div>
            <h2 className='text-xl font-bold text-gray-500'>No Interview Feedback Record Found</h2>
            <Button onClick={()=>router.replace('/dashboard')}><Home className='h-4 w-4' /> Go Home</Button>
        </div>
          :
        <>
        {/* Hero */}
        <div className='animate-fade-up relative overflow-hidden rounded-3xl gradient-brand animate-gradient p-8 text-white shadow-brand-lg'>
            <div className='pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl' />
            <div className='flex items-center gap-3'>
              <Trophy className='h-8 w-8 text-yellow-300' />
              <h2 className='text-3xl font-extrabold'>Congratulations!</h2>
            </div>
            <p className='mt-2 text-white/85'>Here is your interview feedback. Review each answer below to improve.</p>
            <div className='mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/15 px-5 py-3 backdrop-blur'>
              <Star className='h-6 w-6 fill-yellow-300 text-yellow-300' />
              <span className='text-sm text-white/80'>Overall rating</span>
              <span className='text-2xl font-bold'>{averageRating}<span className='text-base font-normal text-white/70'>/10</span></span>
            </div>
        </div>

        <p className='animate-fade-up delay-100 mt-6 text-sm text-gray-500'>
          Find below each interview question with the correct answer, your answer, and feedback for improvement.
        </p>

        <div className='mt-4 space-y-3'>
        {feedbackList&&feedbackList.map((item,index)=>(
            <Collapsible key={index} className='animate-fade-up' style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
            <CollapsibleTrigger className='group flex w-full items-center justify-between gap-4 rounded-xl border border-gray-100 bg-white p-4 text-left font-medium text-gray-800 shadow-sm transition-all hover:border-brand-200 hover:shadow-md'>
              <span className='flex items-center gap-3'>
                <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-xs font-bold text-brand-600'>{index+1}</span>
                {item.question}
              </span>
              <ChevronsUpDown className='h-5 w-5 shrink-0 text-gray-400 transition-transform group-data-[state=open]:rotate-180'/>
            </CollapsibleTrigger>
            <CollapsibleContent>
               <div className='mt-2 flex flex-col gap-2 pl-2'>
                <div className='flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800'>
                  <Star className='h-4 w-4 shrink-0 fill-amber-400 text-amber-400' /><strong>Rating:</strong> {item.rating}
                </div>
                <div className='rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-900'>
                  <span className='flex items-center gap-1.5 font-semibold'><User className='h-4 w-4' /> Your Answer</span>
                  <p className='mt-1'>{item.userAns}</p>
                </div>
                <div className='rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-900'>
                  <span className='flex items-center gap-1.5 font-semibold'><CheckCircle2 className='h-4 w-4' /> Correct Answer</span>
                  <p className='mt-1'>{item.correctAns}</p>
                </div>
                <div className='rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-700'>
                  <span className='flex items-center gap-1.5 font-semibold'><MessageSquareText className='h-4 w-4' /> Feedback</span>
                  <p className='mt-1'>{item.feedback}</p>
                </div>
               </div>
            </CollapsibleContent>
            </Collapsible>
        ))}
        </div>

        <div className='mt-8'>
          <Button size='lg' onClick={()=>router.replace('/dashboard')}><Home className='h-5 w-5' /> Go Home</Button>
        </div>
  </>}

    </div>
  )
}

export default Feedback
