"use client"
import { db } from '@/utils/db';
import { MockInterview } from '@/utils/schema';
import { eq } from 'drizzle-orm';
import React, { useEffect, useState } from 'react'
import QuestionsSection from './_components/QuestionsSection';
import RecordAnswerSection from './_components/RecordAnswerSection';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Flag } from 'lucide-react';

function StartInterview({params}) {

    const [interviewData,setInterviewData]=useState();
    const [interviewQuestions,setMockInterviewQuestion]=useState();
    const [activeQuestionIndex,setActiveQuestionIndex]=useState(0);
    useEffect(()=>{
        GetInterviewDetails();
    },[]);

    /**
     * Used to Get Interview Details by MockId/Interview Id
     */
    const GetInterviewDetails=async()=>{
      const result=await db.select().from(MockInterview)
      .where(eq(MockInterview.mockId,params.interviewId))
      let jsonMockResp = result[0].jsonMockResp;

          // Clean up the JSON string
          jsonMockResp = jsonMockResp.replace(/```json/g, '').replace(/```/g, '');

          const parsedJson = JSON.parse(jsonMockResp);


          const questionBank = parsedJson.interviewQuestions || parsedJson;
          
      setMockInterviewQuestion(questionBank);
      setInterviewData(result[0]);
  } 
  

  const totalQues = interviewQuestions?.length;
  return (
    <div className='py-8'>
        {/* Progress bar */}
        {totalQues > 0 && (
          <div className='animate-fade-up mb-6'>
            <div className='mb-2 flex items-center justify-between text-sm font-medium text-gray-500'>
              <span>Question {activeQuestionIndex + 1} of {totalQues}</span>
              <span>{Math.round(((activeQuestionIndex + 1) / totalQues) * 100)}%</span>
            </div>
            <div className='h-2 w-full overflow-hidden rounded-full bg-brand-100'>
              <div
                className='gradient-brand h-full rounded-full transition-all duration-500 ease-out'
                style={{ width: `${((activeQuestionIndex + 1) / totalQues) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
            {/* Questions  */}
            <QuestionsSection
            mockInterviewQuestion={interviewQuestions}
            activeQuestionIndex={activeQuestionIndex}
            />

            {/* Video/ Audio Recording  */}
            <RecordAnswerSection
             mockInterviewQuestion={interviewQuestions}
             activeQuestionIndex={activeQuestionIndex}
             interviewData={interviewData}
            />
        </div>
        <div className='mt-6 flex justify-end gap-4'>
          {activeQuestionIndex>0&&
          <Button variant='outline' onClick={()=>setActiveQuestionIndex(activeQuestionIndex-1)}><ChevronLeft className='h-4 w-4' /> Previous</Button>}
          {activeQuestionIndex!=totalQues-1&&
           <Button onClick={()=>setActiveQuestionIndex(activeQuestionIndex+1)}>Next Question <ChevronRight className='h-4 w-4' /></Button>}
          {activeQuestionIndex==totalQues-1 &&
          <Link href={'/dashboard/interview/'+interviewData?.mockId+"/feedback"}>
          <Button><Flag className='h-4 w-4' /> End Interview</Button>
          </Link>}


        </div>
    </div>
  )
}

export default StartInterview