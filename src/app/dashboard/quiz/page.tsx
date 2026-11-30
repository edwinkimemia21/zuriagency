"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface QuizQuestionData {
  id: string
  category: string
  question: string
  options: string[]
  answered: boolean
  selected: number | null
  isCorrect: boolean | null
  correctIndex: number | null
  reward: number | null
}

interface QuizData {
  enabled: boolean
  date: string
  reward: number
  dailyLimit: number
  unlocked: boolean
  referralsThisMonth: number
  requiredReferrals: number
  referralsRemaining: number
  monthKey: string
  answeredCount: number
  correctCount: number
  earnedToday: number
  totalQuizEarnings: number
  remaining: number
  dayComplete: boolean
  questions: QuizQuestionData[]
}

interface AnswerResponse {
  correct: boolean
  selected: number
  correctIndex: number
  reward: number
  unlocked: boolean
  earningsLocked: boolean
  referralsThisMonth: number
  requiredReferrals: number
  referralsRemaining: number
  answeredCount: number
  correctCount: number
  earnedToday: number
  totalQuizEarnings: number
  remaining: number
  dayComplete: boolean
  message: string
}

async function readQuizResponse(response: Response): Promise<QuizData> {
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(payload.error || "Could not load fun questions.")
  }
  return payload as QuizData
}

export default function FunQuestionsPage() {
  const [data, setData] = useState<QuizData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [actionError, setActionError] = useState("")

  const loadQuiz = useCallback(async () => {
    try {
      const response = await fetch("/api/quiz", { cache: "no-store" })
      const payload = await readQuizResponse(response)
      setData(payload)
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load fun questions.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    fetch("/api/quiz", { cache: "no-store" })
      .then(readQuizResponse)
      .then((payload) => {
        if (cancelled) return
        setData(payload)
        setError("")
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError instanceof Error ? loadError.message : "Could not load fun questions.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleAnswer = async (questionId: string) => {
    const choice = selected[questionId]
    if (choice === undefined || submitting) return

    setSubmitting(questionId)
    setActionError("")

    try {
      const response = await fetch("/api/quiz/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, selected: choice }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setActionError(payload.error || "Could not submit your answer.")
        if (
          response.status === 403 ||
          response.status === 409 ||
          response.status === 429
        ) {
          await loadQuiz()
        }
        return
      }

      const result = payload as AnswerResponse
      setData((current) =>
        current
          ? {
              ...current,
              unlocked: result.unlocked,
              referralsThisMonth: result.referralsThisMonth,
              requiredReferrals: result.requiredReferrals,
              referralsRemaining: result.referralsRemaining,
              answeredCount: result.answeredCount,
              correctCount: result.correctCount,
              earnedToday: result.earnedToday,
              totalQuizEarnings: result.totalQuizEarnings,
              remaining: result.remaining,
              dayComplete: result.dayComplete,
              questions: current.questions.map((question) =>
                question.id === questionId
                  ? {
                      ...question,
                      answered: true,
                      selected: result.selected,
                      isCorrect: result.correct,
                      correctIndex: result.correctIndex,
                      reward: result.reward,
                    }
                  : question
              ),
            }
          : current
      )
    } catch {
      setActionError("Network error. Please try again.")
    } finally {
      setSubmitting(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-lux-gold" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-lux-text-light hover:text-lux-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6 text-sm text-red-700">
            {error || "Fun questions are unavailable right now."}
          </CardContent>
        </Card>
      </div>
    )
  }

  const progress = Math.min(100, (data.answeredCount / Math.max(1, data.dailyLimit)) * 100)
  const referralProgress = Math.min(
    100,
    (data.referralsThisMonth / Math.max(1, data.requiredReferrals)) * 100
  )

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-lux-text-light hover:text-lux-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
        <div className="mt-3 flex items-start gap-3">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-lux-gold/15">
            <Sparkles className="h-5 w-5 text-lux-gold-dark" />
          </div>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-lux-navy">
              Daily Fun Questions
            </h1>
            <p className="text-lux-text-light mt-1">
              {!data.enabled
                ? "Fun questions are taking a short break. Please check back later."
                : data.unlocked
                  ? `Answer up to ${data.dailyLimit} Kenyan trivia questions a day and earn KES ${data.reward} for every correct answer.`
                  : `Answer up to ${data.dailyLimit} Kenyan trivia questions a day and earn KES ${data.reward} for every correct answer. Earnings stay locked until you complete ${data.requiredReferrals} active referrals this month.`}
            </p>
          </div>
        </div>
      </div>

      {data.enabled && !data.unlocked && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100">
                <Lock className="h-6 w-6 text-amber-700" />
              </div>
              <div className="flex-1">
                <h2 className="font-heading text-xl font-bold text-amber-900">
                  Your quiz earnings are locked
                </h2>
                <p className="mt-1 text-sm text-amber-800">
                  You can still answer questions. Correct answers are saved and will
                  unlock automatically after {data.requiredReferrals} active
                  referrals this month. You have {data.referralsThisMonth} of{" "}
                  {data.requiredReferrals}.
                </p>
                <div className="mt-4 max-w-md">
                  <div className="h-2 overflow-hidden rounded-full bg-amber-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${referralProgress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-amber-700">
                    {data.referralsRemaining > 0
                      ? `${data.referralsRemaining} more active referral${data.referralsRemaining === 1 ? "" : "s"} needed.`
                      : "Requirement met."}{" "}
                    The requirement resets on the 1st of each month (EAT).
                  </p>
                </div>
                <Link href="/dashboard/referrals" className="mt-4 inline-block">
                  <Button className="bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-heading font-bold">
                    Go to referrals
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {data.enabled && (
        <Card className="overflow-hidden border-0 shadow-lg">
          <CardContent className="bg-gradient-to-r from-lux-navy to-lux-navy-light p-5 sm:p-6 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-lux-gold/80">
                  Today&apos;s progress
                </p>
                <p className="mt-1 font-heading text-2xl font-bold">
                  {data.answeredCount} of {data.dailyLimit} answered
                </p>
                <p className="mt-1 text-sm text-white/60">
                  {data.dayComplete
                    ? data.unlocked
                      ? `You earned KES ${data.earnedToday.toLocaleString()} today. New questions at midnight EAT.`
                      : `You earned KES ${data.earnedToday.toLocaleString()} today, locked until you complete ${data.requiredReferrals} active referrals this month.`
                    : data.unlocked
                      ? `KES ${data.reward} per correct answer · KES ${(data.reward * data.dailyLimit).toLocaleString()} available today`
                      : `KES ${data.reward} per correct answer · earnings locked until ${data.requiredReferrals} active referrals this month`}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="font-heading text-lg font-bold text-lux-gold">
                    KES {data.earnedToday.toLocaleString()}
                  </p>
                  <p className="text-[10px] text-white/60">
                    {data.unlocked ? "Earned today" : "Locked today"}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="font-heading text-lg font-bold">{data.correctCount}</p>
                  <p className="text-[10px] text-white/60">Correct</p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="font-heading text-lg font-bold">{data.remaining}</p>
                  <p className="text-[10px] text-white/60">Left today</p>
                </div>
              </div>
            </div>
            <div className="mt-5">
              <div className="h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-lux-gold transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/50">
                <span>{Math.round(progress)}% complete</span>
                <span>All-time fun-question earnings: KES {data.totalQuizEarnings.toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!data.enabled && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-5 text-sm text-amber-800">
            Fun questions are taking a short break. Please check back later.
          </CardContent>
        </Card>
      )}

      {data.dayComplete && data.enabled && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="flex items-start gap-3 p-5">
            <Trophy className="h-5 w-5 flex-shrink-0 text-green-600" />
            <div>
              <p className="font-heading font-semibold text-green-800">
                You&apos;ve completed today&apos;s questions!
              </p>
              <p className="mt-1 text-sm text-green-700">
                You answered {data.correctCount} correctly and earned KES{" "}
                {data.earnedToday.toLocaleString()}.{" "}
                {data.unlocked
                  ? "Come back after midnight EAT for a new set."
                  : `Your earnings are locked until you complete ${data.requiredReferrals} active referrals this month.`}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {data.enabled && (
        <div className="space-y-4">
          {data.questions.map((question, questionIndex) => (
            <Card key={question.id} className="border-lux-gold/10 shadow-sm">
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lux-navy text-xs font-bold text-white">
                      {questionIndex + 1}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-lux-gold/20 bg-lux-gold/10 text-lux-gold-dark"
                    >
                      {question.category}
                    </Badge>
                  </div>
                  <span className="text-xs font-semibold text-lux-gold-dark">
                    +KES {data.reward}
                  </span>
                </div>

                <h2 className="mt-3 font-heading text-lg font-semibold text-lux-navy">
                  {question.question}
                </h2>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {question.options.map((option, optionIndex) => {
                    const chosen = selected[question.id] === optionIndex
                    const showCorrect =
                      question.answered && question.correctIndex === optionIndex
                    const showWrong =
                      question.answered &&
                      question.isCorrect === false &&
                      question.selected === optionIndex

                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={question.answered || submitting === question.id}
                        onClick={() =>
                          setSelected((current) => ({ ...current, [question.id]: optionIndex }))
                        }
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all",
                          "disabled:cursor-default",
                          showCorrect
                            ? "border-green-400 bg-green-50 text-green-800"
                            : showWrong
                              ? "border-red-300 bg-red-50 text-red-700"
                              : question.answered
                                ? "border-gray-200 bg-gray-50 text-gray-400"
                                : chosen
                                  ? "border-lux-gold bg-lux-gold/10 text-lux-navy shadow-sm"
                                  : "border-gray-200 bg-white text-lux-text hover:border-lux-gold/50 hover:bg-lux-gold/5"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                            showCorrect
                              ? "border-green-400 bg-green-500 text-white"
                              : showWrong
                                ? "border-red-300 bg-red-500 text-white"
                                : chosen
                                  ? "border-lux-gold bg-lux-gold text-white"
                                  : "border-gray-200 text-lux-text-light"
                          )}
                        >
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        <span className="flex-1">{option}</span>
                        {showCorrect && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                        {showWrong && <XCircle className="h-4 w-4 text-red-500" />}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-sm">
                    {question.answered ? (
                      question.isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-green-700">
                          <CheckCircle2 className="h-4 w-4" />
                          {data.unlocked
                            ? `Correct! KES ${(question.reward ?? 0).toLocaleString()} added to your earnings.`
                            : `Correct! KES ${(question.reward ?? 0).toLocaleString()} saved — locked until ${data.requiredReferrals} active referrals this month.`}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-red-600">
                          <XCircle className="h-4 w-4" />
                          Not quite — the correct answer is highlighted above.
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-lux-text-light">
                        Choose one answer, then lock it in.
                      </span>
                    )}
                  </div>
                  {!question.answered && (
                    <Button
                      type="button"
                      onClick={() => handleAnswer(question.id)}
                      disabled={
                        selected[question.id] === undefined || submitting === question.id
                      }
                      className="bg-lux-gold hover:bg-lux-gold-dark text-lux-navy font-heading font-bold"
                    >
                      {submitting === question.id ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : null}
                      Lock Answer
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
