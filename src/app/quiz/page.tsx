"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { encode, decode, formatDuration } from "@/lib/formatter"; 
import { useMutation, useQuery } from '@tanstack/react-query'
import axios from "@/lib/axios";
import { useState, useEffect, Suspense } from "react";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

type Quiz = {
  id?: number;
  title: string;
  description: string;
  timeLimitSeconds: string;
};

type Question = {
  id?: number;
  type: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  position: number;
};

type Attempt = {
  answers: string[];
  id: number;
  quizId: number;
  startedAt: string;
  submittedAt: string | null;
  quiz: Quiz[];
}


export default function QuizDetailsPage() {

  return (
    <Suspense fallback={<QuizPageFallback />}>
      <QuizDetailsContent />
    </Suspense>
  );
}

function QuizPageFallback() {
  return (
    <div
      className="relative flex h-screen min-h-screen flex-col overflow-hidden bg-slate-900 text-slate-900 justify-center items-center"
      style={{
        backgroundImage: "url('/bg-animated.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <h1 className="text-3xl font-semibold text-slate-50 text-center">
        Loading...
      </h1>
    </div>
  );
}

function QuizDetailsContent() {
  const params = useSearchParams();
  const router = useRouter();

  const code = params?.get("code");
  const number = params?.get("number");
  const session = params?.get("session");

  const [quizDetails, setQuizDetails] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<string | null>(null);
  const [currentAttempt, setCurrentAttempt] = useState<Attempt | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    const handleBlur = () => {
      recordEvent('lost focus')
    };
    
    const handleCopy = (e: ClipboardEvent) => {
      recordEvent('copied something')
    };
    
    const handleVisibility = () => {
      if (document.hidden) {
        recordEvent('left the tab')
      }
    };
    window.addEventListener("blur", handleBlur);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [number, currentAttempt]);

  const { data: quizData, isLoading: quizDataLoading, error: quizDataError, refetch: refetchQuizData } = useQuery({
    queryKey: [`quiz`, params.get('code')],
    queryFn: () => axios.get(`/quizzes/${decode(params.get('code'))}`).then((res) => res.data),
    enabled: !!params.get('code')
  });

  useEffect(() => {
    if(!quizData){
      return;
    }
    setQuizDetails({
      ...quizData,
      timeLimitMinutes: quizData.timeLimitSeconds / 60
    });
    setQuestions([ ...quizData.questions ].map(val => {
      return {
        ...val
      }
    }))
    
  }, [quizData])

  useEffect(() => {
    if(number){
      setCurrentQuestion(questions[number - 1])
      if(answers[number - 1] !== null){
        setCurrentAnswer(answers[number - 1] || null)
      }
    }
  }, [number, questions]);

  useEffect(() => {
    if(!session){
      return;
    }
    let storedAnswers = window.localStorage.getItem('answers');
    if(storedAnswers){
      storedAnswers = JSON.parse(storedAnswers);
      if(storedAnswers.attemptId === decode(session)){
        setAnswers(storedAnswers.answers)
      }
    }
    else{
      router.push(`/quiz?code=${code}`)
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: `Attempt record is missing.`
      });
    }
    let storedAttempt = window.localStorage.getItem('attempt');
    if(storedAttempt){
      storedAttempt = JSON.parse(storedAttempt);
      if(storedAttempt.quizId === decode(code)){
        setCurrentAttempt(storedAttempt.attempt);
        return;
      }
    }
    Swal.fire({
      icon: "error",
      title: "Oops...",
      text: `Attempt record is missing.`
    })
    .then(response => {
      if(response.isConfirmed){
        router.push(`/quiz?code=${code}`)
      }
    });
  }, [session])

  useEffect(() => {
    if(!session){
      return;
    }
    window.localStorage.setItem('answers', JSON.stringify({
      attemptId: decode(session),
      answers
    }))
  }, [answers])

  useEffect(() => {
    if (!currentAttempt?.startedAt || !quizDetails?.timeLimitMinutes) {
      setRemainingSeconds(null);
      return;
    }

    const normalizeTimestamp = (value: string) => {
      const withT = value.includes("T") ? value : value.replace(" ", "T");
      return /([zZ]|[+-]\d{2}:\d{2})$/.test(withT) ? withT : `${withT}Z`;
    };

    const startTime = new Date(normalizeTimestamp(currentAttempt.startedAt));
    if (Number.isNaN(startTime.getTime())) {
      setRemainingSeconds(null);
      return;
    }

    const limitSeconds = Math.max(
      0,
      Math.round(Number(quizDetails.timeLimitMinutes) * 60)
    );

    const updateCountdown = () => {
      const elapsedSeconds = Math.floor((Date.now() - startTime.getTime()) / 1000);
      setRemainingSeconds(limitSeconds - elapsedSeconds);
    };

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [currentAttempt?.startedAt, quizDetails?.timeLimitMinutes]);

  const recordEvent = (event: string) => {
    if(!session){
      return;
    }
    const payload = {
      number,
      event
    }
    eventMutation.mutate({ event: JSON.stringify(payload), attemptId: currentAttempt.id })
  }

  const handleAnswerChange = (event: ChangeEvent<HTMLInputElement>) => setCurrentAnswer(event.target.value);

  const handleSubmitAttempt = () => {
    Swal.fire({
      title: "Are you sure?",
      text: "Are you sure you want to submit your answers for this quiz?",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes"
    }).then((result) => {
      if (result.isConfirmed) {
        if(currentAnswer === null || currentAnswer === ""){
          submitAttemptMutation.mutate({ id: currentAttempt.id })
          return;
        }
        submitAnswerMutation.mutate({
          attemptId: decode(session),
          questionId: currentQuestion.id,
          value: currentAnswer
        });
      }
    });
  }

  const handleStartAttempt = () => {
    window.localStorage.removeItem("attempt");
    window.localStorage.removeItem("answers");
    startAttemptMutation.mutate({ quizId: quizDetails.id });
  }

  const handleSubmitAnswer = () => {
    if(questions.length === parseInt(number)){
      handleSubmitAttempt()
      return;
    }

    if(currentAnswer === null || currentAnswer === ""){
      router.push(`/quiz?code=${code}&number=${parseInt(number)+1}&session=${session}`)
      return;
    }
    submitAnswerMutation.mutate({
      attemptId: decode(session),
      questionId: currentQuestion.id,
      value: currentAnswer
    });
  }

  const handleSubmitQuit = () => {
    Swal.fire({
      title: "Are you sure?",
      text: "Are you sure you want to quit now? Your answers will not be saved",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes"
    }).then((result) => {
      if (result.isConfirmed) {
        router.push("/")
      }
    });
  }

  const startAttemptMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        const response = await axios.post(`/attempts`, payload)
        return response.data
      }
      catch(e){
        throw new Error("Failed to start attempt");
      }
    },
    onSuccess: (response) => {
      window.localStorage.setItem('attempt', JSON.stringify({
        quizId: quizDetails.id,
        attempt: response
      }));
      window.localStorage.setItem('answers', JSON.stringify({
        attemptId: response.id,
        answers: [ ...questions ].map(val => null)
      }))
      setCurrentAttempt(response);
      setCurrentAnswer(null)
      router.push(`/quiz?code=${code}&number=1&session=${encode(response.id)}`)
    },
  })

  const submitAnswerMutation = useMutation({
    mutationFn: async (payload) => {
      const attemptId = payload.attemptId;
      delete payload.attemptId;
      const response = await axios.post(`/attempts/${attemptId}/answer`, payload)
      return response.data
    },
    onSuccess: (response) => {
      if(questions.length === parseInt(number)){
        submitAttemptMutation.mutate({ id: currentAttempt.id })
        return;
      }
      setAnswers(prev => prev.map((val, i) => i === (parseInt(number) - 1) ? currentAnswer : val))
      setCurrentAnswer(null);
      router.push(`/quiz?code=${code}&number=${parseInt(number)+1}&session=${session}`)
    },
    onError: (err) => {
      router.push(`/quiz?code=${code}`)
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: err.response?.data?.error || "Something went wrong."
      });
    }
  })

  const submitAttemptMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        const response = await axios.post(`/attempts/${payload.id}/submit`)
        return response.data
      }
      catch(e){
        throw new Error("Failed to submit attempt");
      }
    },
    onSuccess: (response) => {
      Swal.fire({
        title: "Good job!",
        text: "Quiz successfully submitted!",
        icon: "success"
      });
      window.localStorage.removeItem("attempt");
      window.localStorage.removeItem("answers");
      router.push(`/results?session=${encode(currentAttempt.id)}`)
    },
  });

  const eventMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        const attemptId = payload.attemptId;
        delete payload.attemptId;
        const response = await axios.post(`/attempts/${attemptId}/events`, payload)
        return response.data
      }
      catch(e){
        throw new Error("Failed to submit event");
      }
    }
  })

  if(!quizDetails || quizDataLoading || quizDataError){
    return (
      <div
        className="relative flex h-screen min-h-screen flex-col overflow-hidden bg-slate-900 text-slate-900 justify-center items-center"
        style={{
          backgroundImage: "url('/bg-animated.svg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <h1 className="text-3xl font-semibold text-slate-50 text-center">
          {quizDataError ? `Quiz not found.` : `Loading...`}
        </h1>
      </div>
    )
  }

  return (
    <div
      className="relative flex h-screen min-h-screen flex-col overflow-hidden bg-slate-900 text-slate-900"
      style={{
        backgroundImage: "url('/bg-animated.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="fixed flex-col inset-x-0 top-0 z-50 flex">
        <div className="flex flex-row h-16 w-full items-center justify-center bg-violet-900 px-3">
          {!number &&
            <Link
              href="/"
              className="absolute left-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-violet-700 text-white transition-transform"
              aria-label="Back to home"
            >
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5" />
                <path d="M12 5l-7 7 7 7" />
              </svg>
            </Link>
          }
          {!number ?
            <h1 className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 bg-clip-text text-3xl font-bold text-transparent">
              CodeBench
            </h1>
            :
            <h1 className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 bg-clip-text text-3xl font-bold text-transparent">
              Question #{number} <span className="text-white">of {questions.length}</span>
            </h1>
          }
        </div>
         {(session && number) &&
           <div
             className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 rounded-tr-full rounded-br-full h-3 transition-[width] duration-700 ease-out"
             style={{ width: `${parseInt((number / questions.length) * 100)}%` }}
           />
         }
      </div>
      <main className={`relative z-10 flex w-full flex-1 flex-col items-center overflow-y-auto px-6 pb-32 pt-28 text-center ${!number ? `justify-center` : ``}`}>
        {(!number) ? 
          <div className="w-full max-w-4xl space-y-16 mb-12">
            <header className="space-y-3">
              <div className="flex flex-col items-center justify-center">
                <div className="flex flex-col flex-shrink justify-center items-center bg-violet-500 rounded-2xl p-4 mt-10 border-4 border-white/50">
                  <p className="text-4xl font-semibold text-white/80">
                    Quiz: {encode(quizDetails.id)}
                  </p>
                </div>
              </div>
              <p className="text-3xl font-semibold text-slate-50 mt-10">
                {quizDetails.title}
              </p>
              <p className="text-2xl text-slate-50 mt-2">
                {quizDetails.description}
              </p>
            </header>

            <div className="space-y-2">
              
              <button
                type="button"
                onClick={handleStartAttempt}
                disabled={startAttemptMutation.isPending}
                className="group relative inline-flex h-20 w-64 items-center justify-center rounded-full border-4 border-violet-900 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 text-white enabled:transition-transform enabled:duration-200 ease-out enabled:hover:-translate-y-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="text-xl font-black uppercase">{startAttemptMutation.isPending ? `LOADING...` : `START QUIZ`}</span>
              </button>
              <p className="leading-relaxed text-slate-600 text-lg text-white">
                {quizDetails.timeLimitMinutes ? `Duration: ${formatDuration(quizDetails.timeLimitMinutes)}` : "No time limit"}
              </p>
            </div>
          </div>
          :
          (number && !currentQuestion) ?
          <div className="w-full max-w-4xl space-y-16 mb-12">
            <header className="space-y-3">
              <p className="text-3xl font-semibold text-slate-50 mt-10">
                Question not found
              </p>
            </header>
          </div>
          :
          <div className="w-full max-w-4xl space-y-12">
            <header className="space-y-3 text-left rounded-2xl border border-white/20 bg-white/20 px-4 py-4 shadow-sm">
              <pre className="leading-relaxed text-slate-600 text-xl sm:text-2xl text-white whitespace-pre-wrap break-words">
                {currentQuestion.prompt}
              </pre>
            </header>

            {currentQuestion.type === "mcq" ?
              <div className="grid gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((val, index) => {
                  return(
                    <div key={index}>
                      <button onClick={() => setCurrentAnswer(parseInt(currentAnswer) === index ? null : index.toString())} type="button" className={`flex flex-row  rounded-[1.7rem] p-1 w-full border-4 cursor-pointer ${parseInt(currentAnswer) === index ? `border-amber-500/50 bg-blue-700/70 font-bold` : `border-slate-500/50 bg-violet-700/40`}`}>
                        <div className={`h-10 w-10 rounded-full text-white flex items-center justify-center mr-3 shrink-0 ${parseInt(currentAnswer) === index ? `bg-amber-600 font-bold` : `bg-violet-900/80`}`}>{String.fromCharCode(65 + index)}</div>
                        <div className="min-h-10 items-center flex">
                          <p className={`text-xl ${parseInt(currentAnswer) === index ? `text-amber-500` : `text-white`}`}>{val}</p>
                        </div>
                      </button>
                    </div>
                  )
                })}
              </div>
              :
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Answer..."
                  value={currentAnswer || ""}
                  onChange={handleAnswerChange}
                  onPaste={() => recordEvent('paste')}
                  className="w-full rounded-2xl border border-slate-200 bg-white/20 px-4 py-3 text-lg text-white shadow-sm outline-none placeholder:text-white transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
              </div>
            }
          </div>
        }
        
      </main>
      {number &&
        <div className="fixed inset-x-0 bottom-0 z-50 flex h-16 items-center justify-center bg-violet-900 px-3">
          <div className="flex w-full max-w-4xl items-center justify-between text-white">
            {number == 1 ?
              <button
                onClick={handleSubmitQuit}
                className="rounded-full border border-white/40 px-6 py-2 text-sm font-semibold text-white transition hover:bg-white/10 cursor-pointer"
              >
                Quit
              </button>
              :
              <Link
                href={`/quiz?code=${code}&number=${parseInt(number)-1}&session=${session}`}
                className="rounded-full border border-white/40 px-6 py-2 text-sm font-semibold text-white transition hover:bg-white/10 cursor-pointer"
              >
                Prev
              </Link>
            }
            <span
              className={`text-base uppercase tracking-wide ${
                (quizDetails.timeLimitMinutes && (remainingSeconds ?? 0) < 0)
                  ? "text-red-500 font-bold"
                  : "text-white"
              }`}
            >
              {quizDetails.timeLimitMinutes
                ? (() => {
                    const seconds =
                      remainingSeconds !== null
                        ? remainingSeconds
                        : quizDetails.timeLimitMinutes * 60;
                    const minutesValue = seconds / 60;
                    const formatted = formatDuration(Math.abs(minutesValue));
                    return seconds < 0 ? `-${formatted}` : formatted;
                  })()
                : "No time limit"}
            </span>
            <button
              onClick={handleSubmitAnswer}
              type="button"
              disabled={submitAnswerMutation.isPending}
              className="rounded-full bg-amber-400 px-6 py-2 text-sm font-semibold text-violet-900 transition enabled:hover:bg-amber-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitAnswerMutation.isPending ? `Loading...` : number == questions.length ? `Submit Quiz` : "Next"}
            </button>
          </div>
        </div>
      }
    </div>
  );
}
