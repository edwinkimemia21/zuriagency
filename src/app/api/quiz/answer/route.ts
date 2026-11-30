import { NextRequest, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getDailyQuestions, getQuizDateKey } from "@/lib/quiz"
import {
  getQuizEligibility,
  unlockQuizEarningsForMonth,
} from "@/lib/quiz-eligibility"
import { getQuizSettings } from "@/lib/settings"

export const dynamic = "force-dynamic"

class QuizAnswerError extends Error {
  status: number
  code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = "QuizAnswerError"
    this.status = status
    this.code = code
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json().catch(() => null)
    const questionId =
      body && typeof body.questionId === "string" ? body.questionId : ""
    const selected = body?.selected

    if (!questionId || !Number.isInteger(selected) || selected < 0 || selected > 3) {
      return NextResponse.json(
        { error: "A valid question and answer option are required." },
        { status: 400 }
      )
    }

    const [user, settings] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { status: true } }),
      getQuizSettings(),
    ])

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Your account must be active to take part in fun questions." },
        { status: 403 }
      )
    }
    if (!settings.enabled) {
      return NextResponse.json(
        { error: "Fun questions are currently unavailable." },
        { status: 403 }
      )
    }

    const eligibility = await getQuizEligibility(
      userId,
      settings.referralRequirement
    )

    const dateKey = getQuizDateKey()
    const todaysQuestions = getDailyQuestions(userId, dateKey, settings.dailyLimit)
    const slot = todaysQuestions.findIndex((item) => item.id === questionId)

    if (slot === -1) {
      return NextResponse.json(
        { error: "This question is not part of today's fun questions." },
        { status: 400 }
      )
    }

    const question = todaysQuestions[slot]
    const isCorrect = selected === question.correctIndex
    const reward = isCorrect ? settings.reward : 0
    const rewardStatus = eligibility.unlocked ? "pending" : "locked"

    if (eligibility.unlocked) {
      await unlockQuizEarningsForMonth(userId, eligibility.monthKey)
    }

    const result = await db.$transaction(async (tx) => {
      const answeredCount = await tx.quizAttempt.count({
        where: { userId, quizDate: dateKey },
      })

      if (answeredCount >= settings.dailyLimit) {
        throw new QuizAnswerError(
          `You have used all ${settings.dailyLimit} questions for today. Come back tomorrow!`,
          429,
          "DAILY_LIMIT"
        )
      }

      const attempt = await tx.quizAttempt.create({
        data: {
          userId,
          questionId: question.id,
          quizDate: dateKey,
          slot,
          selected,
          isCorrect,
          reward,
        },
      })

      if (isCorrect && reward > 0) {
        const commission = await tx.commission.create({
          data: {
            userId,
            amount: reward,
            type: "quiz",
            status: rewardStatus,
            description: eligibility.unlocked
              ? `Fun question reward - ${question.category}`
              : `Fun question reward - ${question.category} (locked until 5 monthly referrals)`,
          },
        })

        await tx.transaction.create({
          data: {
            userId,
            type: "quiz",
            amount: reward,
            status: rewardStatus,
            reference: `QUIZ-${attempt.id}`,
            description: eligibility.unlocked
              ? `Fun question reward - KES ${reward.toFixed(2)}`
              : `Fun question reward KES ${reward.toFixed(2)} - locked until 5 active referrals this month`,
          },
        })

        await tx.quizAttempt.update({
          where: { id: attempt.id },
          data: { commissionId: commission.id },
        })
      }

      const [todayAttempts, quizTotals] = await Promise.all([
        tx.quizAttempt.findMany({
          where: { userId, quizDate: dateKey },
          select: { isCorrect: true, reward: true },
        }),
        tx.commission.aggregate({
          where: { userId, type: "quiz" },
          _sum: { amount: true },
        }),
      ])

      const totalAnswered = todayAttempts.length
      const earnedToday = todayAttempts.reduce((total, item) => total + item.reward, 0)
      const correctCount = todayAttempts.filter((item) => item.isCorrect).length

      return {
        correct: isCorrect,
        selected,
        correctIndex: question.correctIndex,
        reward: attempt.reward,
        unlocked: eligibility.unlocked,
        earningsLocked: !eligibility.unlocked,
        referralsThisMonth: eligibility.referralsThisMonth,
        requiredReferrals: eligibility.requiredReferrals,
        referralsRemaining: Math.max(
          0,
          eligibility.requiredReferrals - eligibility.referralsThisMonth
        ),
        answeredCount: Math.min(totalAnswered, settings.dailyLimit),
        correctCount,
        earnedToday,
        totalQuizEarnings: quizTotals._sum.amount || 0,
        remaining: Math.max(0, settings.dailyLimit - totalAnswered),
        dayComplete: totalAnswered >= settings.dailyLimit,
      }
    })

    return NextResponse.json(
      {
        ...result,
        message: result.correct
          ? result.earningsLocked
            ? `Correct! KES ${result.reward.toFixed(2)} is locked until you complete ${result.requiredReferrals} active referrals this month.`
            : `Correct! KES ${result.reward.toFixed(2)} has been added to your earnings.`
          : "Not quite. Better luck with the next one!",
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof QuizAnswerError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      )
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "You have already answered this question today.",
          code: "ALREADY_ANSWERED",
        },
        { status: 409 }
      )
    }

    console.error("Quiz answer error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
