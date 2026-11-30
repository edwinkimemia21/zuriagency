import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getDailyQuestions, getQuizDateKey } from "@/lib/quiz"
import {
  getQuizEligibility,
  unlockQuizEarningsForMonth,
} from "@/lib/quiz-eligibility"
import { getQuizSettings } from "@/lib/settings"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { status: true },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Your account must be active to take part in fun questions." },
        { status: 403 }
      )
    }

    const settings = await getQuizSettings()
    const dateKey = getQuizDateKey()
    const questions = getDailyQuestions(userId, dateKey, settings.dailyLimit)

    const [eligibility, attempts, quizTotals] = await Promise.all([
      getQuizEligibility(userId, settings.referralRequirement),
      db.quizAttempt.findMany({
        where: { userId, quizDate: dateKey },
        orderBy: { createdAt: "asc" },
      }),
      db.commission.aggregate({
        where: { userId, type: "quiz" },
        _sum: { amount: true },
      }),
    ])
    if (eligibility.unlocked) {
      await unlockQuizEarningsForMonth(userId, eligibility.monthKey)
    }

    const attemptMap = new Map(attempts.map((attempt) => [attempt.questionId, attempt]))
    const answeredCount = Math.min(attempts.length, settings.dailyLimit)
    const correctCount = attempts.filter((attempt) => attempt.isCorrect).length
    const earnedToday = attempts.reduce((total, attempt) => total + attempt.reward, 0)
    const remaining = Math.max(0, settings.dailyLimit - attempts.length)

    return NextResponse.json({
      enabled: settings.enabled,
      date: dateKey,
      reward: settings.reward,
      dailyLimit: settings.dailyLimit,
      unlocked: eligibility.unlocked,
      referralsThisMonth: eligibility.referralsThisMonth,
      requiredReferrals: eligibility.requiredReferrals,
      referralsRemaining: Math.max(
        0,
        eligibility.requiredReferrals - eligibility.referralsThisMonth
      ),
      monthKey: eligibility.monthKey,
      answeredCount,
      correctCount,
      earnedToday,
      totalQuizEarnings: quizTotals._sum.amount || 0,
      remaining,
      dayComplete: remaining === 0,
      questions: settings.enabled
        ? questions.map((question) => {
            const attempt = attemptMap.get(question.id)
            return {
              id: question.id,
              category: question.category,
              question: question.question,
              options: question.options,
              answered: Boolean(attempt),
              selected: attempt?.selected ?? null,
              isCorrect: attempt?.isCorrect ?? null,
              correctIndex: attempt ? question.correctIndex : null,
              reward: attempt?.reward ?? null,
            }
          })
        : [],
    })
  } catch (error) {
    console.error("Quiz fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
