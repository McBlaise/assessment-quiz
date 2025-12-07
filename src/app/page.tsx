"use client"
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, FormEvent, ChangeEvent } from 'react';
import Swal from "sweetalert2";
import axios from "@/lib/axios";
import { encode, decode } from "@/lib/formatter"; 

export default function Home() {

  const router = useRouter();

  const [showCodeModal, setShowCodeModal] = useState<boolean>(false);
  const [quizCode, setQuizCode] = useState<string>("");

  const openPrompt = () => {
    Swal.fire({
      title: "Enter Code",
      input: "text",
      inputAttributes: {
        autocapitalize: "on",
        style: `height: 100px; font-size: 60px; text-align: center; text-transform: uppercase; margin-top: 15px; font-weight: bold; width: 280px; margin-left: auto; margin-right: auto`,
        maxlength: "4"
      },
      confirmButtonText: "Look up",
      showLoaderOnConfirm: true,
      preConfirm: async (code: string) => {
        try {
          const response = await axios.get(`/quizzes/${decode(code)}`)

          return response.data;
        } catch (error) {
          Swal.showValidationMessage(`
            Quiz doesn't exist.
          `);
        }
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: `<p style="font-size: 17px">QUIZ: ${encode(result.value.id)}</p>${result.value.title}</p>`,
          confirmButtonText: "Go to quiz",
        }).then(res => {
          if(res.isConfirmed){
            router.push(`/quiz?code=${encode(result.value.id)}`)
          }
        });
      }
    });
  }

  const handleEdit = () => {
    Swal.fire({
      title: "Enter Code",
      input: "text",
      inputAttributes: {
        autocapitalize: "on",
        style: `height: 100px; font-size: 60px; text-align: center; text-transform: uppercase; margin-top: 15px; font-weight: bold; width: 280px; margin-left: auto; margin-right: auto`,
        maxlength: "4"
      },
      confirmButtonText: "Look up",
      showLoaderOnConfirm: true,
      preConfirm: async (code: string) => {
        try {
          const response = await axios.get(`/quizzes/${decode(code)}`)

          return response.data;
        } catch (error) {
          Swal.showValidationMessage(`
            Quiz doesn't exist.
          `);
        }
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: `<p style="font-size: 17px">QUIZ: ${encode(result.value.id)}</p>${result.value.title}</p>`,
          confirmButtonText: "Go to quiz",
        }).then(res => {
          if(res.isConfirmed){
            router.push(`/createQuiz?code=${encode(result.value.id)}`)
          }
        });
      }
    });
  }

  const handleResult = () => {
    Swal.fire({
      title: "Enter Reference #",
      input: "text",
      inputAttributes: {
        autocapitalize: "on",
        style: `height: 100px; font-size: 60px; text-align: center; text-transform: uppercase; margin-top: 15px; font-weight: bold; width: 280px; margin-left: auto; margin-right: auto`,
        maxlength: "4"
      },
      confirmButtonText: "Get Result",
    }).then((result) => {
      if (result.isConfirmed) {
        router.push(`/results?session=${result.value}`)
      }
    });
  }

  return (
    <div
      className="relative flex max-h-screen flex-col overflow-hidden bg-slate-900 text-slate-900"
      style={{
        backgroundImage: "url('./bg-animated.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="w-full max-w-4xl space-y-16">
          <header className="space-y-6">
            <h1 className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 bg-clip-text text-6xl font-bold text-transparent">
              Welcome to CodeBench
            </h1>
            <p className="text-lg leading-relaxed text-slate-600 text-white">
              Build custom questions, share them instantly, and get responses in real time. 
              Perfect for classrooms, teams, and anyone who needs a simple way to test knowledge.
            </p>
          </header>

          <div className="space-y-6">
            <button
              onClick={openPrompt}
              className="group relative inline-flex h-20 w-64 items-center justify-center rounded-full border-4 border-violet-900 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 text-white transition-transform duration-200 ease-out hover:-translate-y-1 cursor-pointer"
            >
              <span className="text-xl font-black uppercase">
                TAKE QUIZ
              </span>
            </button>
            <div className="flex items-center justify-center gap-4 text-sm font-black uppercase text-white/80">
              <span className="h-px w-10 bg-white/40" />
              <span>OR</span>
              <span className="h-px w-10 bg-white/40" />
            </div>
            <div className="flex flex-row justify-center">
              <Link
                href="/createQuiz"
                className="block text-xl font-semibold text-white transition hover:text-amber-400"
              >
                CREATE QUIZ
              </Link>
              <span className="text-white text-xl font-bold mx-5">|</span>
              <button
                onClick={handleResult}
                type="button"
                className="block text-xl font-semibold text-white transition hover:text-amber-400 cursor-pointer"
              >
                GET RESULT
              </button>
            </div>
          </div>
        </div>
      </main>

      {/*temporarily commenting this out since it makes more sense for the edit button to be hidden witht the current setup, I can explain this further if necessary*/}
      {/*<footer className="absolute bottom-0 w-full z-10 h-20 text-sm font-semibold flex flex-col text-slate-700">
        <div className="flex items-center justify-center gap-16 h-full">
          <button
            onClick={handleEdit}
            type="button"
            className="uppercase font-bold transition hover:text-amber-400 text-white cursor-pointer"
          >
            Edit Quiz
          </button>
          <button
            onClick={handleResult}
            type="button"
            className="uppercase font-bold transition hover:text-amber-400 text-white cursor-pointer"
          >
            Get Result
          </button>
        </div>
      </footer>*/}
    </div>
  );
}
