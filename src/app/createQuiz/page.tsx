"use client";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from "@/lib/axios";
import Swal from "sweetalert2";
import { encode, decode, formatDuration } from "@/lib/formatter"; 
import { useRouter, useSearchParams } from "next/navigation";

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

type SortableQuestionCardProps = {
  question: Question;
  sortableId: string | number;
  onEdit: (question: Question) => void;
  onRemove: (question: Question) => void;
};

export default function CreateQuizPage() {

    return (
    <Suspense fallback={<CreateQuizPageFallback />}>
      <CreateQuizDetailsContent />
    </Suspense>
  );
}

function CreateQuizPageFallback() {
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

function CreateQuizDetailsContent() {

  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();

  const [quizDetails, setQuizDetails] = useState<Quiz>({
    title: "",
    description: "",
    timeLimitSeconds: "",
  });
  const [quizFormValid, setQuizFormValid] = useState<boolean>(false);
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [questionForm, setQuestionForm] = useState<Question>({
    type: "mcq",
    prompt: "",
    options: [],
    correctAnswer: "",
    position: 0,
  });
  const [questionFormValid, setQuestionFormValid] = useState<boolean>(false);
  const [deleteQuestionID, setDeleteQuestionID] = useState<number | undefined>();
  
  const { data: quizData, isLoading: quizDataLoading, error: quizDataError, refetch: refetchQuizData } = useQuery({
    queryKey: [`quiz`, params.get('code')],
    queryFn: () => axios.get(`/quizzes/${decode(params.get('code'))}`).then((res) => res.data),
    enabled: !!params.get('code')
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 8,
      },
    }),
  );

  const getQuestionIdentifier = (question: Question) =>
    question.id ?? `temp-${question.position}`;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldOrder = [ ...questions ];

    const oldIndex = oldOrder.findIndex(
      (question) => getQuestionIdentifier(question) === active.id,
    );
    const newIndex = oldOrder.findIndex(
      (question) => getQuestionIdentifier(question) === over.id,
    );

    if (oldIndex === -1 || newIndex === -1) {
      return oldOrder;
    }

    const reordered = arrayMove(oldOrder, oldIndex, newIndex).map(
      (question, index) => ({
        ...question,
        position: index,
      }),
    );
    const newOrder = [ ...reordered ]

    setQuestions(newOrder);
    sortMutation.mutate({questions: newOrder})
  };

  useEffect(() => {
    setQuizFormValid(!!quizDetails.title && !!quizDetails.description)
  }, [quizDetails])

  useEffect(() => {
    if(questionForm.type === "mcq"){
      setQuestionFormValid(
        !!questionForm.prompt && 
        !!questionForm.correctAnswer &&
        questionForm.options.filter(val => val).length === 4
      )
    }
    else{
      setQuestionFormValid(
        !!questionForm.prompt && 
        !!questionForm.correctAnswer
      )
    }
  }, [questionForm])

  useEffect(() => {
    if(!quizData){
      setShowQuizForm(true)
      return;
    }
    setQuizDetails({
      ...quizData,
      timeLimitSeconds: quizData.timeLimitSeconds / 60
    });
    setQuestions([ ...quizData.questions ].map(val => {
      return {
        ...val,
        options: val.options || []
      }
    }))
    setShowQuizForm(false)
  }, [quizData])

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuizDetails((prev) => ({ ...prev, title: event.target.value }));
  };

  const handleDescriptionChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setQuizDetails((prev) => ({ ...prev, description: event.target.value }));
  };

  const handleDurationChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuizDetails((prev) => ({ ...prev, timeLimitSeconds: event.target.value }));
  };

  const handleChoiceChange = (value: string, index: number) => {
    setQuestionForm((prev) => {
      const options = prev.options;
      options[index] = value;
      return {
        ...prev,
        options: [ ...options ]
      }
    })
  }

  const resetQuestionForm = () =>
    setQuestionForm({
      type: "mcq",
      prompt: "",
      options: [],
      correctAnswer: "",
      position: 0,
    });

  const handleQuestionTypeSelect = (type: string) => {
    setQuestionForm((prev) => ({ 
      ...prev, 
      type
    }));
  };

  const handleQuestionPromptChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setQuestionForm((prev) => ({ ...prev, prompt: event.target.value }));
  };

  const openQuestionModal = () => {
    resetQuestionForm();
    setIsQuestionModalOpen(true);
  };

  const closeQuestionModal = () => {
    setIsQuestionModalOpen(false);
  };

  const handleCreateQuiz = async () => {
    try{
      await quizMutation.mutate({
        ...quizDetails,
        timeLimitSeconds: quizDetails.timeLimitSeconds ? parseInt(quizDetails.timeLimitSeconds) : 0,
        isPublished: true
      })
    }
    catch(e){
      console.log(e)
    }
  };

  const addQuestion = () => {
    openQuestionModal();
  };

  const handleEditQuestion = (question: Question) => {
    setQuestionForm(question);
    setIsQuestionModalOpen(true);
  };

  const handleAnswerSelect = (value: string) => {
    if(questionForm.correctAnswer === value){
      setQuestionForm((prev) => ({ ...prev, correctAnswer: ""}));
      return;
    }
    setQuestionForm((prev) => ({ ...prev, correctAnswer: value}))
  }

  const removeQuestion = (question: Question) => {
    const id = question.id;
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!"
    }).then((result) => {
      if (result.isConfirmed) {
        setDeleteQuestionID(id);
        deleteQuestionMutation.mutate({ id })
      }
    });
  };

  const handleQuestionFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try{
      await questionMutation.mutate({
        ...questionForm,
        position: questionForm.id ? questionForm.position : questions.length
      })
    }
    catch(e){
      console.log(e)
    }
  };

  const handleDone = async () => {
    Swal.fire({
      title: `<p style="font-size: 20px">CODE</p><strong style="font-size: 50px; background-color: #F2F2F2;">&nbsp;${encode(quizDetails.id)}&nbsp;</strong>`,
      html: `
        Make sure to copy the code for reference.
      `,
      showCloseButton: true,
      focusConfirm: false,
      confirmButtonText: `Back to Home`
    }).then((result) => {
      if (result.isConfirmed) {
        router.push(`/`);
      }
    });
  }

  const quizMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        payload.timeLimitSeconds = payload.timeLimitSeconds * 60;
        const response = await axios[payload.id ? `patch` : `post`](`/quizzes${payload.id ? `/${payload.id}` : ``}`, payload)
        return response.data
      }
      catch(e){
        throw new Error("Failed to create quiz");
      }
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: [`quiz`, encode(response.id)] });
      setShowQuizForm(false);
      response.timeLimitSeconds = response.timeLimitSeconds / 60;
      setQuizDetails(response)
      const newParams = new URLSearchParams(params.toString());
      newParams.set("code", encode(response.id));
      router.push(`?${newParams.toString()}`);
      refetchQuizData()
    },
  })

  const questionMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        if(payload.type !== "mcq"){
          payload.options = [];
        }
        const response = await axios[payload.id ? `patch` : `post`](`/${payload.id ? `questions/${payload.id}` : `quizzes/${quizDetails.id}/questions`}`, payload)
        return {
          ...response.data,
          options: response.data.options || []
        };
      }
      catch(e){
        throw new Error("Failed to create question");
      }
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: [`quiz`, encode(quizDetails.id)] });
      setQuestions((prev) => questionForm.id ? [
        ...prev.map((val, i) => {
          return {
            ...(val.id === questionForm.id ? response : val),
          }
        })
      ] : [
        ...prev,
        response,
      ]);
      closeQuestionModal();
    },
  })

  const deleteQuestionMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        const response = await axios.delete(`/questions/${payload.id}`)
        return response.data
      }
      catch(e){
        throw new Error("Failed to delete question");
      }
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: [`quiz`, encode(quizDetails.id)] });
      setQuestions((prev) =>
        prev
          .filter((question) => question.id !== deleteQuestionID)
          .map((question, index) => ({ ...question, position: index })),
      );
    },
  })

  const sortMutation = useMutation({
    mutationFn: async (payload) => {
      try{
        const response = await axios.patch(`/reorder`, payload)
        return response.data
      }
      catch(e){
        throw new Error("Failed to reorder");
      }
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: [`quiz`, encode(quizDetails.id)] });
    },
  })

  return (
    <div
      className="relative min-h-screen bg-slate-900 text-slate-900"
      style={{
        backgroundImage: "url('/bg-animated.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-center bg-violet-900 px-3 shadow-lg">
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
      <main className="relative z-10 flex flex-1 items-start justify-center px-6 pb-16 pt-28">
        <div className="w-full max-w-4xl">
          <div className="space-y-10">
            {!quizDataLoading ?
              <section className="space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <h1 className="text-3xl font-semibold text-slate-50">
                    Quiz Details
                  </h1>
                  {(!showQuizForm && quizDetails.id) && (
                    <button
                      type="button"
                      onClick={() => setShowQuizForm(true)}
                      className="inline-flex items-center gap-2 rounded-full border border-white bg-white/90 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-violet-700 transition hover:bg-white cursor-pointer"
                      aria-label="Edit quiz details"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19.5 3 21l1.5-4L16.5 3.5Z" />
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                {(!showQuizForm && quizDetails.id) ?
                  <div className="space-y-4 bg-white/10 rounded-2xl border-4 flex flex-col justify-center items-center border-white/50 p-8">
                    <h1 className="text-3xl font-semibold text-slate-50">
                      {quizDetails.title}
                    </h1>
                    <p className="text-2xl text-slate-50 mt-2">
                      {quizDetails.description}
                    </p>
                    <p className="text-2xl text-amber-500 mt-2">
                      {quizDetails.timeLimitSeconds ? `Duration: ${formatDuration(quizDetails.timeLimitSeconds)}` : "No time limit"}
                    </p>
                    {/*<div className="flex flex-col justify-center items-center bg-violet-500 rounded-2xl p-4 mt-10 border-4 border-white/50">
                      <p className="text-4xl font-semibold text-white/80">
                        Code: {encode(quizDetails.id)}
                      </p>
                    </div>*/}
                  </div>
                  :
                  <div className="space-y-4">
                    <input
                      type="text"
                      placeholder="Title"
                      value={quizDetails.title}
                      onChange={handleTitleChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white/20 px-4 py-3 text-lg text-white shadow-sm outline-none placeholder:text-white transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                    />

                    <textarea
                      placeholder="Write a message"
                      value={quizDetails.description}
                      onChange={handleDescriptionChange}
                      rows={4}
                      className="w-full rounded-2xl border border-slate-200 bg-white/20 px-4 py-3 text-lg text-white shadow-sm outline-none placeholder:text-white transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                    />

                    <input
                      type="number"
                      placeholder="Duration (minutes)"
                      value={quizDetails.timeLimitSeconds}
                      onChange={handleDurationChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white/20 px-4 py-3 text-lg text-white shadow-sm outline-none placeholder:text-white transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                    />
                  </div>
                }
              </section>
              :
              <h1 className="text-3xl font-semibold text-slate-50 text-center">
                Loading...
              </h1>
            }
            {showQuizForm &&
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={quizMutation.isPending || !quizFormValid}
                  onClick={handleCreateQuiz}
                  className="rounded-full border-4 border-violet-900 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 px-8 py-3 text-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed enabled:transition-transform enabled:duration-200 ease-out enabled:hover:-translate-y-1 cursor-pointer"
                >
                  {quizMutation.isPending ? "Saving..." : "Save Details"}
                </button>
              </div>
            }
            {(quizDetails.id && !quizDataLoading) && (
              <section className="space-y-6 border-t border-slate-200 pt-8">
                <div>
                  <h2 className="text-2xl font-semibold text-white">
                    Questions
                  </h2>
                </div>

                <div className="space-y-4">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={questions.map(getQuestionIdentifier)}
                      strategy={verticalListSortingStrategy}
                    >
                      {questions.map((question) => {
                        const sortableId = getQuestionIdentifier(question);
                        return (
                          <SortableQuestionCard
                            key={sortableId}
                            question={question}
                            sortableId={sortableId}
                            onEdit={handleEditQuestion}
                            onRemove={removeQuestion}
                          />
                        );
                      })}
                    </SortableContext>
                  </DndContext>
                </div>

                <button
                  type="button"
                  onClick={addQuestion}
                  className="w-full rounded-2xl border border-dashed border-white py-3 text-center text-base font-semibold text-white hover:text-slate-600 transition hover:border-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  Add Question
                </button>
                {questions.length > 0 &&
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleDone}
                      className="rounded-full border-4 border-violet-900 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 px-8 py-3 text-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed enabled:transition-transform enabled:duration-200 ease-out enabled:hover:-translate-y-1 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                }
              </section>
            )}
          </div>
        </div>
      </main>

      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4">
          <form
            onSubmit={handleQuestionFormSubmit}
            className="w-full max-w-2xl space-y-6 rounded-3xl bg-white p-8 shadow-2xl border-4 border-violet-900"
          >
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase text-slate-500">
                Question Type
              </p>
              <div className="flex rounded-full bg-slate-100 p-1">
                {[
                  { value: "mcq", label: "Multiple choice" },
                  { value: "short", label: "Short answer" },
                ].map(({ value, label }) => {
                  const isActive = questionForm.type === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleQuestionTypeSelect(value)}
                      className={`cursor-pointer flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-violet-600 text-white shadow"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p
                className="text-sm font-semibold uppercase text-slate-500"
              >
                Question
              </p>
              <textarea
                id="questionPrompt"
                value={questionForm.prompt}
                onChange={handleQuestionPromptChange}
                rows={4}
                placeholder="Type your question here..."
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
              />
            </div>
            {questionForm.type === "mcq" ?
              <div className="space-y-2">
                <p
                  className="text-sm font-semibold uppercase text-slate-500"
                >
                  Choices
                </p>
                <div className="flex flex-row items-center">
                  <button type="button" className={`${questionForm.correctAnswer == "0" ? `font-bold border-green-600 text-green-600` : `border-slate-100 text-slate-500`} border-2 flex flex-row items-center bg-slate-100 h-12 w-12 rounded-2xl px-4 mr-2 cursor-pointer`} onClick={() => handleAnswerSelect("0")}>
                    <span className="text-xl">A</span>
                  </button>
                  <input
                    type="text"
                    placeholder="Choice A"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => handleChoiceChange(event.target.value, 0)}
                    value={questionForm.options[0] || ""}
                    className="w-full h-12 rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                </div>
                <div className="flex flex-row items-center">
                  <button type="button" className={`${questionForm.correctAnswer == "1" ? `font-bold border-green-600 text-green-600` : `border-slate-100 text-slate-500`} border-2 flex flex-row items-center bg-slate-100 h-12 w-12 rounded-2xl px-4 mr-2 cursor-pointer`} onClick={() => handleAnswerSelect("1")}>
                    <span className="text-xl">B</span>
                  </button>
                  <input
                    type="text"
                    placeholder="Choice B"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => handleChoiceChange(event.target.value, 1)}
                    value={questionForm.options[1] || ""}
                    className="w-full h-12 rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                </div>
                <div className="flex flex-row items-center">
                  <button type="button" className={`${questionForm.correctAnswer == "2" ? `font-bold border-green-600 text-green-600` : `border-slate-100 text-slate-500`} border-2 flex flex-row items-center bg-slate-100 h-12 w-12 rounded-2xl px-4 mr-2 cursor-pointer`} onClick={() => handleAnswerSelect("2")}>
                    <span className="text-xl">C</span>
                  </button>
                  <input
                    type="text"
                    placeholder="Choice C"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => handleChoiceChange(event.target.value, 2)}
                    value={questionForm.options[2] || ""}
                    className="w-full h-12 rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                </div>
                <div className="flex flex-row items-center">
                  <button type="button" className={`${questionForm.correctAnswer == "3" ? `font-bold border-green-600 text-green-600` : `border-slate-100 text-slate-500`} border-2 flex flex-row items-center bg-slate-100 h-12 w-12 rounded-2xl px-4 mr-2 cursor-pointer`} onClick={() => handleAnswerSelect("3")}>
                    <span className="text-xl">D</span>
                  </button>
                  <input
                    type="text"
                    placeholder="Choice D"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => handleChoiceChange(event.target.value, 3)}
                    value={questionForm.options[3] || ""}
                    className="w-full h-12 rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                </div>
                <span className="text-xs text-slate-500">Click the letter of the correct answer</span>
              </div>
              :
              <div className="space-y-2">
                <p
                  className="text-sm font-semibold uppercase text-slate-500"
                >
                  Answer
                </p>
                <div className="flex flex-row items-center">
                  <input
                    type="text"
                    placeholder="Answer"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => handleAnswerSelect(event.target.value)}
                    value={questionForm.correctAnswer}
                    className="w-full h-12 rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
                  />
                </div>
                <span className="text-xs text-slate-500">Type in the correct answer</span>
              </div>
            }
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeQuestionModal}
                className="rounded-full px-5 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={questionMutation.isPending || !questionFormValid}
                className="rounded-full bg-violet-600 px-6 py-2 text-sm font-semibold text-white shadow-lg transition enabled:hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {questionForm.id ? `Update` : `Save`} Questions
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function SortableQuestionCard({
  question,
  sortableId,
  onEdit,
  onRemove,
}: SortableQuestionCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-3 rounded-2xl border border-white/20 bg-white/20 px-4 py-4 shadow-sm ${
        isDragging ? "shadow-2xl ring-2 ring-white/70" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-white">
            #{question.position + 1} ·{" "}
            {question.type === "mcq" ? "Multiple choice" : "Short answer"}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(question)}
            className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white px-4 py-1 text-sm font-semibold text-slate-500 hover:text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-white/20 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onRemove(question)}
            className="inline-flex items-center gap-2 rounded-full border border-rose-300/60 bg-red-400 px-4 py-1 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-rose-500/30 cursor-pointer"
          >
            Remove
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/30 p-2 text-white shadow-sm transition hover:bg-white/40 active:cursor-grabbing cursor-grab touch-none select-none"
            aria-label="Reorder question"
            {...attributes}
            {...listeners}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="opacity-80 block"
            >
              <path
                d="M8 5H5v3M5 5l4 4m7-4h3v3m0-3-4 4m4 7v3h-3m3 0-4-4M5 15v3h3M5 18l4-4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="sr-only">Drag to reorder question</span>
          </button>
        </div>
      </div>

      <pre className="text-base text-white line-clamp">
        {question.prompt}
      </pre>
    </div>
  );
}
