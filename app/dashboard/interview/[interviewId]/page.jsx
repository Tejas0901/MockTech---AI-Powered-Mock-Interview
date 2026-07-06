"use client"
import { Button } from '@/components/ui/button'
import { db } from '@/utils/db'
import { MockInterview } from '@/utils/schema'
import { eq } from 'drizzle-orm'
import { Lightbulb, WebcamIcon, Briefcase, Code2, Clock, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import Webcam from 'react-webcam'

function Interview({params}) {

    const [interviewData,setInterviewData]=useState();
    const [webCamEnabled,setWebCamEnabled]=useState();
    useEffect(()=>{
        console.log(params.interviewId)
        GetInterviewDetails();
    },[])

    /**
     * Used to Get Interview Details by MockId/Interview Id
     */
    const GetInterviewDetails=async()=>{
        const result=await db.select().from(MockInterview)
        .where(eq(MockInterview.mockId,params.interviewId))

        setInterviewData(result[0]);
    }
  return (
    <div className='mx-auto max-w-5xl py-10'>
        <div className='animate-fade-up'>
          <h1 className='text-4xl font-extrabold tracking-tight text-gray-900'>
            Let&apos;s Get <span className='gradient-text'>Started</span>
          </h1>
          <p className='mt-2 text-gray-500'>Review your interview details and enable your camera to begin.</p>
        </div>

        <div className='mt-8 grid grid-cols-1 gap-6 md:grid-cols-2'>
            <div className='animate-fade-up delay-100 flex flex-col gap-5'>
                <div className='rounded-2xl border border-gray-100 bg-white p-6 shadow-sm'>
                    <h3 className='mb-4 text-sm font-semibold uppercase tracking-wider text-brand-600'>Interview Details</h3>
                    <div className='space-y-4'>
                      <div className='flex items-start gap-3'>
                        <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600'><Briefcase className='h-4 w-4' /></div>
                        <div>
                          <p className='text-xs text-gray-400'>Job Role / Position</p>
                          <p className='font-semibold text-gray-900'>{interviewData?.jobPosition}</p>
                        </div>
                      </div>
                      <div className='flex items-start gap-3'>
                        <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600'><Code2 className='h-4 w-4' /></div>
                        <div>
                          <p className='text-xs text-gray-400'>Job Description / Tech Stack</p>
                          <p className='font-semibold text-gray-900'>{interviewData?.jobDesc}</p>
                        </div>
                      </div>
                      <div className='flex items-start gap-3'>
                        <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600'><Clock className='h-4 w-4' /></div>
                        <div>
                          <p className='text-xs text-gray-400'>Years of Experience</p>
                          <p className='font-semibold text-gray-900'>{interviewData?.jobExperience}</p>
                        </div>
                      </div>
                    </div>
                </div>
                <div className='rounded-2xl border border-amber-200 bg-amber-50 p-5'>
                   <h2 className='flex items-center gap-2 font-semibold text-amber-700'> <Lightbulb className='h-5 w-5' />Information</h2>
                    <p className='mt-2 text-sm text-amber-700/90'>{process.env.NEXT_PUBLIC_INFORMATION}</p>
                </div>
            </div>

            <div className='animate-fade-up delay-200 flex flex-col gap-4'>
           {webCamEnabled? <Webcam
           onUserMedia={()=>setWebCamEnabled(true)}
           onUserMediaError={()=>setWebCamEnabled(false)}
           mirrored={true}
            className='aspect-square w-full rounded-2xl border border-gray-100 object-cover shadow-sm'
           />
           :
           <>
            <div className='flex aspect-square w-full items-center justify-center rounded-2xl border border-dashed border-brand-200 bg-brand-50/40'>
              <WebcamIcon className='h-24 w-24 text-brand-300' />
            </div>
            <Button variant="outline" className="w-full" onClick={()=>setWebCamEnabled(true)}>Enable Web Cam and Microphone</Button>
            </>
           }
            </div>
        </div>

        <div className='mt-8 flex justify-end'>
            <Link href={'/dashboard/interview/'+params.interviewId+'/start'}>
            <Button size='lg'>Start Interview <ArrowRight className='h-5 w-5' /></Button>
            </Link>
        </div>
    </div>
  )
}

export default Interview