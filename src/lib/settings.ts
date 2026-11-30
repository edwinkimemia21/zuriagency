import { db } from "@/lib/db"

export const DEFAULT_MEMBERSHIP_FEE = 1000
export const DEFAULT_SIGNUP_BONUS = 500
export const DEFAULT_QUIZ_ENABLED = true
export const DEFAULT_QUIZ_REWARD = 10
export const DEFAULT_QUIZ_DAILY_LIMIT = 5
export const DEFAULT_QUIZ_REFERRAL_REQUIREMENT = 5

export type QuizSettings = {
  enabled: boolean
  reward: number
  dailyLimit: number
  referralRequirement: number
}

async function getSettingNumber(key: string, fallback: number): Promise<number> {
  try {
    const setting = await db.setting.findUnique({ where: { key } })
    const parsed = setting ? Number.parseFloat(setting.value) : NaN
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
  } catch {
    return fallback
  }
}

export async function getMembershipFee(): Promise<number> {
  const fee = await getSettingNumber("membership_fee", DEFAULT_MEMBERSHIP_FEE)
  return Math.round(fee)
}

export async function getSignupBonus(): Promise<number> {
  return getSettingNumber("signup_bonus", DEFAULT_SIGNUP_BONUS)
}

export async function getPublicSettings(): Promise<{
  membershipFee: number
  signupBonus: number
}> {
  const [membershipFee, signupBonus] = await Promise.all([
    getMembershipFee(),
    getSignupBonus(),
  ])
  return { membershipFee, signupBonus }
}

export async function getQuizSettings(): Promise<QuizSettings> {
  try {
    const settings = await db.setting.findMany({
      where: {
        key: {
          in: [
            "quiz_enabled",
            "quiz_reward",
            "quiz_daily_limit",
            "quiz_referral_requirement",
          ],
        },
      },
    })
    const map: Record<string, string> = {}
    for (const setting of settings) map[setting.key] = setting.value

    const enabledValue = map.quiz_enabled?.trim().toLowerCase()
    const enabled = enabledValue
      ? !["false", "0", "off", "no"].includes(enabledValue)
      : DEFAULT_QUIZ_ENABLED

    const reward = Number.parseFloat(map.quiz_reward ?? "")
    const dailyLimit = Number.parseInt(map.quiz_daily_limit ?? "", 10)
    const referralRequirement = Number.parseInt(
      map.quiz_referral_requirement ?? "",
      10
    )

    return {
      enabled,
      reward:
        Number.isFinite(reward) && reward >= 0
          ? Math.round(reward * 100) / 100
          : DEFAULT_QUIZ_REWARD,
      dailyLimit:
        Number.isFinite(dailyLimit) && dailyLimit > 0
          ? Math.min(dailyLimit, 20)
          : DEFAULT_QUIZ_DAILY_LIMIT,
      referralRequirement:
        Number.isFinite(referralRequirement) && referralRequirement >= 0
          ? Math.min(referralRequirement, 50)
          : DEFAULT_QUIZ_REFERRAL_REQUIREMENT,
    }
  } catch {
    return {
      enabled: DEFAULT_QUIZ_ENABLED,
      reward: DEFAULT_QUIZ_REWARD,
      dailyLimit: DEFAULT_QUIZ_DAILY_LIMIT,
      referralRequirement: DEFAULT_QUIZ_REFERRAL_REQUIREMENT,
    }
  }
}
