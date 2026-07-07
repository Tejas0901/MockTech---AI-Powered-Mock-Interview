"use client"
import React, { useState } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@/components/ui/dialog"
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { sendJsonMessage } from '@/utils/GeminiAIModal'
import { LoaderCircle, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/utils/db'
import { MockInterview } from '@/utils/schema'
import { v4 as uuidv4 } from 'uuid';
import { useUser } from '@clerk/nextjs'
import moment from 'moment'
import { useRouter } from 'next/navigation'

function AddNewInterview() {
    const [openDailog,setOpenDailog]=useState(false)
    const [jobPosition,setJobPosition]=useState();
    const [jobDesc,setJobDesc]=useState();
    const [jobExperience,setJobExperience]=useState();
    const [loading,setLoading]=useState(false);
    const router=useRouter();
    const {user}=useUser();
    // Normalize whatever shape Gemini returns into a flat array of
    // { question, answer } objects the interview UI can consume.
    const extractQuestions=(data)=>{
        const arr=Array.isArray(data)
            ? data
            : (data?.interviewQuestions || data?.questions || []);
        return arr.filter(q=>q?.question && q?.answer);
    }

    const onSubmit=async(e)=>{
        e.preventDefault()
        setLoading(true)

        const InputPrompt="Job position: "+jobPosition+", Job Description: "+jobDesc+", Years of Experience : "+jobExperience+" , Depends on Job Position, Job Description & Years of Experience give us "+process.env.NEXT_PUBLIC_INTERVIEW_QUESTION_COUNT+" Interview question along with Answer in JSON format, Give us question and answer field on JSON"

        try {
            // sendJsonMessage handles fence-stripping, parsing, validation and
            // one corrective retry, so a malformed AI response can never reach
            // the DB insert below.
            const parsed=await sendJsonMessage(
                InputPrompt,
                (data)=>extractQuestions(data).length>0
            );
            const questions=extractQuestions(parsed);

            const resp=await db.insert(MockInterview)
            .values({
                mockId:uuidv4(),
                jsonMockResp:JSON.stringify(questions),
                jobPosition:jobPosition,
                jobDesc:jobDesc,
                jobExperience:jobExperience,
                createdBy:user?.primaryEmailAddress?.emailAddress,
                createdAt:moment().format('DD-MM-yyyy')
            }).returning({mockId:MockInterview.mockId});

            if(resp?.[0]?.mockId)
            {
                setOpenDailog(false);
                router.push('/dashboard/interview/'+resp[0].mockId)
            }
        } catch (error) {
            console.error("Failed to generate interview:", error);
            toast("Couldn't generate the interview. Please try again.");
        } finally {
            setLoading(false);
        }
    }
  return (
    <div className='h-full'>
        <div
          className='card-hover glow-ring group flex h-full min-h-[150px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 bg-white/70 p-10 backdrop-blur transition-all hover:border-brand-400 hover:bg-brand-50/50'
          onClick={()=>setOpenDailog(true)}
        >
            <div className='gradient-brand flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90'>
              <Plus className='h-6 w-6' />
            </div>
            <h2 className='text-base font-semibold text-gray-700 group-hover:text-brand-600'>Add New Interview</h2>
        </div>
        <Dialog open={openDailog} onOpenChange={setOpenDailog}>

        <DialogContent className="max-w-2xl">
            <DialogHeader >
            <DialogTitle className="text-2xl font-bold" >
              Tell us about your <span className="gradient-text">interview</span>
            </DialogTitle>
            <DialogDescription className="text-gray-500">
              Add details about your job position, description and years of experience.
            </DialogDescription>
            </DialogHeader>

            <form onSubmit={onSubmit}>
                <div className='space-y-4'>
                    <div>
                        <label className='mb-1.5 block text-sm font-medium text-gray-700'>Job Role / Job Position</label>
                        <Input placeholder="Ex. Full Stack Developer" required
                        onChange={(event)=>setJobPosition(event.target.value)}
                        />
                    </div>
                    <div>
                        <label className='mb-1.5 block text-sm font-medium text-gray-700'>Job Description / Tech Stack (In Short)</label>
                        <Textarea placeholder="Ex. React, Angular, NodeJs, MySql etc"
                        required
                        onChange={(event)=>setJobDesc(event.target.value)} />
                    </div>
                    <div>
                        <label className='mb-1.5 block text-sm font-medium text-gray-700'>Years of Experience</label>
                        <Input placeholder="Ex. 5"  type="number"  max="100"
                        required
                        onChange={(event)=>setJobExperience(event.target.value)}
                        />
                    </div>
                </div>
                <div className='mt-7 flex justify-end gap-4'>
                    <Button type="button" variant="ghost" onClick={()=>setOpenDailog(false)}>Cancel</Button>
                    <Button type="submit" disabled={loading} >
                        {loading?
                        <>
                        <LoaderCircle className='animate-spin' /> Generating from AI
                        </>:'Start Interview'
                    }
                        </Button>
                </div>
            </form>
        </DialogContent>
        </Dialog>

    </div>
  )
}

export default AddNewInterview