"use client"
import { db } from '@/utils/db';
import { MockInterview } from '@/utils/schema';
import { useUser } from '@clerk/nextjs'
import { desc, eq } from 'drizzle-orm';
import React, { useEffect, useState } from 'react'
import InterviewItemCard from './InterviewItemCard';

function InterviewList() {

    const {user}=useUser();
    const [interviewList,setInterviewList]=useState([]);

    useEffect(()=>{
        user&&GetInterviewList();
    },[user])

    const GetInterviewList=async()=>{
        const result=await db.select()
        .from(MockInterview)
        .where(eq(MockInterview.createdBy,user?.primaryEmailAddress?.emailAddress))
        .orderBy(desc(MockInterview.id));

        console.log(result);
        setInterviewList(result);
    }

  return (
    <div className='mt-4'>
        <div className='mb-4 flex items-center gap-3'>
          <h2 className='text-2xl font-bold tracking-tight text-gray-900'>Previous Mock Interviews</h2>
          {interviewList?.length > 0 && (
            <span className='rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-700'>
              {interviewList.length}
            </span>
          )}
        </div>

        <div className='grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'>
            {interviewList?.length>0?interviewList.map((interview,index)=>(
                <div
                  key={index}
                  className='animate-fade-up'
                  style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
                >
                  <InterviewItemCard interview={interview} />
                </div>
            ))
            :
            [1,2,3,4].map((item,index)=>(
                <div key={index} className='h-[120px] w-full animate-shimmer rounded-2xl'>
                </div>
            ))
        }
        </div>
    </div>
  )
}

export default InterviewList