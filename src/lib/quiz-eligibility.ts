import { db } from "@/lib/db"
import { getQuizMonthKey, getQuizMonthRange } from "@/lib/quiz"
import { getQuizSettings } from "@/lib/settings"

export type QuizEligibility = {
  monthKey: string
  referralsThisMonth: number
  requiredReferrals: number
  unlocked: boolean
}

/**
 * Fun-question rewards are funded by referral activity, so a member needs
 * enough active referrals in the current EAT month before earnings unlock.
 * Only referrals whose referee is an active (paid) member count.
 */
export async function getQuizEligibility(
  userId: string,
  requiredReferrals: number,
  now: Date = new Date()
): Promise<QuizEligibility> {
  const { start, end } = getQuizMonthRange(now)

  const referralsThisMonth = await db.referral.count({
    where: {
      referrerId: userId,
      status: "completed",
      createdAt: { gte: start, lt: end },
      referee: { is: { status: "active" } },
    },
  })

  return {
    monthKey: getQuizMonthKey(now),
    referralsThisMonth,
    requiredReferrals,
    unlocked: referralsThisMonth >= requiredReferrals,
  }
}

/**
 * Release this month's locked quiz rewards once the member qualifies.
 * Rewards from earlier months do not carry over, so only the current
 * EAT month is unlocked.
 */
export async function unlockQuizEarningsForMonth(
  userId: string,
  monthKey: string
): Promise<number> {
  try {
    const attempts = await db.quizAttempt.findMany({
      where: {
        userId,
        quizDate: { startsWith: `${monthKey}-` },
        commissionId: { not: null },
      },
      select: { id: true, commissionId: true },
    })

    const commissionIds = attempts
      .map((attempt) => attempt.commissionId)
      .filter((id): id is string => Boolean(id))

    if (commissionIds.length === 0) return 0

    const references = attempts.map((attempt) => `QUIZ-${attempt.id}`)

    const [commissions] = await db.$transaction([
      db.commission.updateMany({
        where: {
          id: { in: commissionIds },
          type: "quiz",
          status: "locked",
        },
        data: { status: "pending" },
      }),
      db.transaction.updateMany({
        where: { reference: { in: references }, status: "locked" },
        data: { status: "pending" },
      }),
    ])

    return commissions.count
  } catch (error) {
    console.error("Quiz earnings unlock error:", error)
    return 0
  }
}

export async function unlockQuizEarningsIfEligible(
  userId: string,
  now: Date = new Date()
): Promise<number> {
  try {
    const settings = await getQuizSettings()
    const eligibility = await getQuizEligibility(
      userId,
      settings.referralRequirement,
      now
    )
    if (!eligibility.unlocked) return 0
    return unlockQuizEarningsForMonth(userId, eligibility.monthKey)
  } catch (error) {
    console.error("Quiz eligibility unlock error:", error)
    return 0
  }
}
