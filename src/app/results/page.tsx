"use client";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useQuery } from '@tanstack/react-query'
import { encode, decode, formatDuration } from "@/lib/formatter"; 
import { useSearchParams, useRouter } from "next/navigation";
import axios from "@/lib/axios";
import moment from "moment";
import Swal from "sweetalert2";

export default function ResultsPage() {

    return (
    <Suspense fallback={<ResultPageFallback />}>
      <ResultDetailsContent />
    </Suspense>
  );
}

function ResultPageFallback() {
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

function ResultDetailsContent() {

  const params = useSearchParams();
  const router = useRouter();

  
  const { data: resultData, isLoading: resultLoading, error: resultError} = useQuery({
    queryKey: [`result`, params.get('session')],
    queryFn: () => axios.get(`/attempts/${decode(params.get('session'))}/result`).then((res) => {
      
      const events = res.data.events;

      return {
        ...res.data,
        details: [ ...res.data.details ].map((val, i) => {
          return {
            ...val,
            events: {
              copy: events.filter(v => {
                const event = JSON.parse(v.event);
                return (i + 1) == event?.number && event.event === "copied something"
              }).length,
              paste: events.filter(v => {
                const event = JSON.parse(v.event);
                return (i + 1) == event?.number && event.event === "paste"
              }).length,
              changedTab: events.filter(v => {
                const event = JSON.parse(v.event);
                return (i + 1) == event?.number && event.event === "left the tab"
              }).length,
              blur: events.filter(v => {
                const event = JSON.parse(v.event);
                return (i + 1) == event?.number && event.event === "lost focus"
              }).length
            }
          }
        })
      };
    }),
    enabled: !!params.get('session')
  });

  useEffect(() => {
    if(resultError?.status === 404){
      router.push(`/`)
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: `Result not found.`
      });
      return;
    }
    if(resultError?.response?.data?.error){
      router.push('/');
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: resultError?.response?.data?.error
      });
    }
    
  }, [resultError])

  const startedAt = moment(resultData?.started_at, [moment.ISO_8601, "YYYY-MM-DD HH:mm:ss"], true)
  const submittedAt = moment(resultData?.submitted_at, [moment.ISO_8601, "YYYY-MM-DD HH:mm:ss"], true)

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
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-center bg-violet-900 px-3">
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
        <h1 className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 bg-clip-text text-3xl font-bold text-transparent">
          CodeBench
        </h1>
      </div>
      <main className="relative z-10 flex w-full flex-1 flex-col items-center overflow-y-auto px-6 pb-32 pt-28">
        {resultLoading && (
          <h1 className="text-3xl font-semibold text-slate-50 text-center">
            Loading result…
          </h1>
        )}
        {resultError && (
          <h1 className="text-3xl font-semibold text-slate-50 text-center">
            Something went wrong while loading the result.
          </h1>
        )}
        {!resultLoading && !resultError && resultData && (
          <div className="w-full max-w-3xl space-y-6 text-white">
            <div className="rounded-2xl border-4 border-white/10 bg-white/10 p-6 border-white/50">
              <p className="text-base font-semibold uppercase  text-slate-50 text-center">
                REFERENCE #
              </p>
              <p className="mt-2 text-5xl font-bold text-white text-center">{params.get('session')}</p>
              <p className="text-base text-slate-50 text-center">
                Copy the referece number to share your result.
              </p>
              <div className="mt-4 mb-5 h-px w-full bg-white/10" />
              <p className="text-xs font-semibold uppercase  text-slate-50">
                Quiz
              </p>
              <p className="mt-2 text-lg font-semibold text-white">{resultData.title}</p>
              <div className="mt-4 mb-5 h-px w-full bg-white/10" />
              <p className="text-xs font-semibold uppercase  text-slate-50">
                Score
              </p>
              <p className="mt-3 text-5xl font-bold">{`${resultData.score}/${resultData.details.length}`}</p>
              <div className="mt-6 grid grid-cols-1 gap-4 text-sm text-slate-200 sm:grid-cols-2">
                <div className="bg-violet-500 rounded-2xl p-4 border-4 border-white/50 rounded-2xl">
                  <p className="text-xs uppercase text-slate-50">Submitted</p>
                  <p className="mt-1 text-lg font-semibold text-white">{submittedAt.format("MMMM DD, YYYY")}</p>
                </div>
                <div className="bg-violet-500 rounded-2xl p-4 border-4 border-white/50 rounded-2xl">
                  <p className="text-xs uppercase text-slate-50">Duration</p>
                  <p className="mt-1 text-lg font-semibold text-white">{formatDuration(Math.max(0, submittedAt.diff(startedAt, "seconds")) / 60)}</p>
                </div>
              </div>
              {((Math.max(0, submittedAt.diff(startedAt, "seconds")) / 60) - (resultData.timeLimitSeconds / 60 ) > 0 && !!resultData.timeLimitSeconds) && (
                <div className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/20 p-4 text-amber-50">
                  <p className="text-xs uppercase opacity-80">Excess Time</p>
                  <p className="mt-1 text-lg font-semibold">{formatDuration((Math.max(0, submittedAt.diff(startedAt, "seconds")) / 60) - (resultData.timeLimitSeconds / 60 ))}</p>
                </div>
              )}
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
              <p className="text-sm font-semibold uppercase  text-slate-50">
                Breakdown
              </p>
              <ul className="mt-4 space-y-3">
                {resultData.details.length === 0 && (
                  <li className="rounded-2xl border border-dashed border-white/10 px-4 py-3 text-sm text-slate-300">
                    No question details recorded.
                  </li>
                )}
                {resultData.details.map((detail: any, index: number) => (
                  <li
                    key={`${detail.questionId}-${index}`}
                    className="rounded-2xl border border-white/5 bg-white/5 px-4 py-3 text-base"
                  >
                    <div className="flex items-center justify-between ">
                      <span className="font-semibold text-white">#{index + 1}</span>
                      <span
                        className={detail.correct ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}
                      >
                        {detail.correct ? "Correct" : "Wrong"}
                      </span>
                    </div>
                    {(!!detail.events?.copy || !!detail.events?.paste || !!detail.events?.changedTab || !!detail.events?.blur) &&
                      <>
                        <hr className="opacity-50 my-2"/>
                        <p className="text-sm font-semibold uppercase  text-slate-50">
                          Recorded Events
                        </p>
                        <div className="grid grid-cols-1 sm:flex sm:flex-row sm:grid-cols-4 mt-2 gap-2">
                          {!!detail.events?.copy &&
                            <div className="flex">
                              <div className="flex flex-row items-center bg-red-400 rounded-full border-4 border-red-400 pr-5">
                                <div className="flex justify-center items-center h-6 w-6 bg-white rounded-full mr-2">
                                  <p className="font-bold text-base text-red-400">{detail.events?.copy}</p>
                                </div>
                                <p className="font-semibold text-sm">Copy</p>
                              </div>
                            </div>
                          }
                          {!!detail.events?.paste &&
                            <div className="flex">
                              <div className="flex flex-row items-center bg-amber-400 rounded-full border-4 border-amber-400 pr-5">
                                <div className="flex justify-center items-center h-6 w-6 bg-white rounded-full mr-2">
                                  <p className="font-bold text-base text-amber-400">{detail.events?.paste}</p>
                                </div>
                                <p className="font-semibold text-sm">Paste</p>
                              </div>
                            </div>
                          }
                          {!!detail.events?.changedTab &&
                            <div className="flex">
                              <div className="flex flex-row items-center bg-purple-400 rounded-full border-4 border-purple-400 pr-5">
                                <div className="flex justify-center items-center h-6 w-6 bg-white rounded-full mr-2">
                                  <p className="font-bold text-base text-purple-400">{detail.events?.changedTab}</p>
                                </div>
                                <p className="font-semibold text-sm">Changed Tab</p>
                              </div>
                            </div>
                          }
                          {!!detail.events?.blur &&
                            <div className="flex">
                              <div className="flex flex-row items-center bg-orange-400 rounded-full border-4 border-orange-400 pr-5">
                                <div className="flex justify-center items-center h-6 w-6 bg-white rounded-full mr-2">
                                  <p className="font-bold text-base text-orange-400">{detail.events?.blur}</p>
                                </div>
                                <p className="font-semibold text-sm">Unfocused Window</p>
                              </div>
                            </div>
                          }
                        </div>
                      </>
                    }
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
