"use client"
import { Button } from '@/components/ui/button'
import Image from 'next/image'
import React, { useEffect, useState } from 'react'
import Webcam from 'react-webcam'
import useSpeechToText from 'react-hook-speech-to-text';
import { Mic, StopCircle } from 'lucide-react'
import { toast } from 'sonner'
import { sendJsonMessage } from '@/utils/GeminiAIModal'
import { db } from '@/utils/db'
import { UserAnswer } from '@/utils/schema'
import { useUser } from '@clerk/nextjs'
import moment from 'moment'

function RecordAnswerSection({ mockInterviewQuestion = {}, activeQuestionIndex, interviewData }) {
    const [userAnswer, setUserAnswer] = useState('');
    const { user } = useUser();
    const [loading, setLoading] = useState(false);
    const interviewQuestions = mockInterviewQuestion;
    const {
        error,
        interimResult,
        isRecording,
        results,
        startSpeechToText,
        stopSpeechToText,
        setResults
    } = useSpeechToText({
        continuous: false,
        useLegacyResults: false
    });

    useEffect(() => {
        results?.forEach((result) => {
            setUserAnswer(prevAns => prevAns + result?.transcript);
        });
    }, [results]);

    useEffect(() => {
        console.log({ userAnswer, isRecording });

        if (userAnswer?.length > 10) {
            console.log("Inside if");
            UpdateUserAnswer();
        }
    }, [userAnswer]);

    const StartStopRecording = async () => {
        if (isRecording) {
            stopSpeechToText();
        } else {
            startSpeechToText();
        }
    }

    const UpdateUserAnswer = async () => {
        try {
            setLoading(true);
            const feedbackPrompt = `Question: ${interviewQuestions[activeQuestionIndex]?.question}, User Answer: ${userAnswer}, Depends on question and user answer for give interview question please give us rating for answer and feedback as area of improvement if any in just 3 to 5 lines to improve it in JSON format with rating field and feedback field`;

            // sendJsonMessage strips fences, parses, validates and retries once,
            // so a malformed feedback response can't throw or write empty data.
            const JsonFeedbackResp = await sendJsonMessage(
                feedbackPrompt,
                (data) => data?.feedback != null && data?.rating != null
            );
            const resp = await db.insert(UserAnswer)
                .values({
                    mockIdRef: interviewData?.mockId,
                    question: interviewQuestions[activeQuestionIndex]?.question,
                    correctAns: interviewQuestions[activeQuestionIndex]?.answer,
                    userAns: userAnswer,
                    feedback: JsonFeedbackResp?.feedback,
                    rating: JsonFeedbackResp?.rating,
                    userEmail: user?.primaryEmailAddress?.emailAddress,
                    createdAt: moment().format('DD-MM-yyyy')
                });

            if (resp) {
                toast('User Answer recorded successfully');
                setUserAnswer('');
                setResults([]);
            }
            setResults([]);
            setLoading(false);
        } catch (error) {
            console.error("Error updating user answer:", error);
            setLoading(false);
        }
    }

    return (
        <div className='animate-fade-up delay-200 flex flex-col items-center gap-5'>
            {/* Webcam frame */}
            <div className='relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 shadow-lg'>
                <Image src={'/webcam.png'} width={160} height={160} className='absolute opacity-30' alt='' />
                <Webcam
                    mirrored={true}
                    className='relative z-10 h-full w-full object-cover'
                />
                {isRecording && (
                    <div className='absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold text-white'>
                        <span className='h-2 w-2 animate-pulse rounded-full bg-white' /> REC
                    </div>
                )}
            </div>

            {/* Live transcript */}
            {userAnswer && (
                <div className='w-full rounded-xl border border-gray-100 bg-white p-4 text-sm text-gray-600 shadow-sm'>
                    {userAnswer}
                </div>
            )}

            <Button
                disabled={loading}
                variant="outline"
                size='lg'
                onClick={StartStopRecording}
                className={isRecording ? 'border-red-300 text-red-600' : ''}
            >
                {isRecording ?
                    <span className='flex animate-pulse items-center gap-2 text-red-600'>
                        <StopCircle className='h-5 w-5' /> Stop Recording
                    </span>
                    :
                    <span className='flex items-center gap-2 text-brand-600'>
                        <Mic className='h-5 w-5' /> Record Answer
                    </span>}
            </Button>
        </div>
    )
}

export default RecordAnswerSection