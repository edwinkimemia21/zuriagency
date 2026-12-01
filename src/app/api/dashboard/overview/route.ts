import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getQuizDateKey } from "@/lib/quiz"
import {
  getQuizEligibility,
  unlockQuizEarningsForMonth,
} from "@/lib/quiz-eligibility"
import { getQuizSettings } from "@/lib/settings"

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const quizDate = getQuizDateKey()

    const quizSettings = await getQuizSettings()
    const quizEligibility = await getQuizEligibility(
      userId,
      quizSettings.referralRequirement
    )
    if (quizEligibility.unlocked) {
      await unlockQuizEarningsForMonth(userId, quizEligibility.monthKey)
    }

    const [user, earningsAgg, pendingAgg, lockedAgg, bonusAgg, directAgg, overrideAgg, referrals, recentCommissions, pendingPayoutAgg, quizAttempts, quizTotals, productAgg, promotedSales] = await Promise.all([
      db.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, phone: true, referralCode: true, mpesaNumber: true, createdAt: true },
      }),
      db.commission.aggregate({ where: { userId, status: { not: "cancelled" } }, _sum: { amount: true } }),
      db.commission.aggregate({ where: { userId, status: "pending" }, _sum: { amount: true } }),
      db.commission.aggregate({ where: { userId, status: "locked" }, _sum: { amount: true } }),
      db.commission.findFirst({ where: { userId, type: "signup_bonus" } }),
      db.commission.aggregate({ where: { userId, type: "direct", status: { not: "cancelled" } }, _sum: { amount: true } }),
      db.commission.aggregate({ where: { userId, type: "override", status: { not: "cancelled" } }, _sum: { amount: true } }),
      db.referral.findMany({ where: { referrerId: userId }, include: { referee: { select: { id: true, name: true, phone: true, createdAt: true } } }, orderBy: { createdAt: "desc" } }),
      db.commission.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.payout.aggregate({ where: { userId, status: "pending" }, _sum: { amount: true } }),
      db.quizAttempt.findMany({
        where: { userId, quizDate },
        select: { isCorrect: true, reward: true },
      }),
      db.commission.aggregate({
        where: { userId, type: "quiz", status: { not: "cancelled" } },
        _sum: { amount: true },
      }),
      // Product earnings count M-Pesa-paid orders only
      db.order.aggregate({
        where: { referrerId: userId, status: { in: ["paid", "confirmed", "shipped", "delivered"] } },
        _sum: { commissionAmount: true },
      }),
      db.order.count({
        where: { referrerId: userId, status: { in: ["paid", "confirmed", "shipped", "delivered"] } },
      }),
    ])

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const activeReferrals = referrals.filter((r) => r.status === "completed")
    const teamMemberIds = activeReferrals.map((r) => r.refereeId)
    const downlineCount = teamMemberIds.length

    let teamSize = downlineCount
    if (teamMemberIds.length > 0) {
      const secondLevel = await db.referral.count({ where: { referrerId: { in: teamMemberIds }, status: "completed" } })
      teamSize += secondLevel
    }

    if (!user.referralCode) {
      return NextResponse.json({ error: "No referral code assigned" }, { status: 400 })
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
      (request.headers.get("x-forwarded-host") ? `https://${request.headers.get("x-forwarded-host")}` : null) ||
      "https://www.zuriagency.co.ke"
    const referralLink = `${baseUrl}/ref/${user.referralCode}`

    // Auto-unlock bonus if eligible (safety net)
    if (bonusAgg?.status === "locked" && activeReferrals.length >= 5) {
      const { checkAndUnlockSignupBonus } = await import("@/lib/commission-engine")
      await checkAndUnlockSignupBonus(userId)
    }

    const grossPending = pendingAgg._sum.amount || 0
    const pendingPayouts = pendingPayoutAgg._sum.amount || 0
    const netPending = Math.max(0, grossPending - pendingPayouts)

    return NextResponse.json({
      user: { name: user.name, email: user.email, phone: user.phone, referralCode: user.referralCode, mpesaNumber: user.mpesaNumber },
      stats: {
        totalEarnings: earningsAgg._sum.amount || 0,
        pendingCommissions: netPending,
        grossPending,
        pendingPayouts,
        lockedBonus: lockedAgg._sum.amount || 0,
        signupBonus: bonusAgg ? { amount: bonusAgg.amount, status: bonusAgg.status } : null,
        activeReferrals: activeReferrals.length,
        teamSize,
        referralsNeededForBonus: Math.max(0, 5 - activeReferrals.length),
      },
      earningsBreakdown: {
        direct: directAgg._sum.amount || 0,
        override: overrideAgg._sum.amount || 0,
        bonus: bonusAgg?.amount || 0,
        quiz: quizTotals._sum.amount || 0,
        product: productAgg._sum.commissionAmount || 0,
      },
      shop: {
        productEarnings: productAgg._sum.commissionAmount || 0,
        promotedSales: promotedSales || 0,
      },
      quiz: {
        enabled: quizSettings.enabled,
        reward: quizSettings.reward,
        dailyLimit: quizSettings.dailyLimit,
        unlocked: quizEligibility.unlocked,
        referralsThisMonth: quizEligibility.referralsThisMonth,
        requiredReferrals: quizEligibility.requiredReferrals,
        referralsRemaining: Math.max(
          0,
          quizEligibility.requiredReferrals - quizEligibility.referralsThisMonth
        ),
        answeredToday: quizAttempts.length,
        correctToday: quizAttempts.filter((attempt) => attempt.isCorrect).length,
        earnedToday: quizAttempts.reduce((total, attempt) => total + attempt.reward, 0),
        totalQuizEarnings: quizTotals._sum.amount || 0,
        dayComplete: quizAttempts.length >= quizSettings.dailyLimit,
      },
      referralLink,
      recentCommissions,
    })
  } catch (error) {
    console.error("Dashboard overview error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
