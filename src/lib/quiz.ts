import { QUIZ_QUESTIONS, type QuizQuestion } from "@/lib/quiz-questions"

/** Quiz days reset at midnight in Kenya (East Africa Time, UTC+3). */
export function getQuizDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)

  const day = parts.find((part) => part.type === "day")?.value ?? "01"
  const month = parts.find((part) => part.type === "month")?.value ?? "01"
  const year = parts.find((part) => part.type === "year")?.value ?? "1970"

  return `${year}-${month}-${day}`
}

/** Quiz referral requirements reset at midnight EAT on the first of each month. */
export function getQuizMonthKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date)

  const month = parts.find((part) => part.type === "month")?.value ?? "01"
  const year = parts.find((part) => part.type === "year")?.value ?? "1970"

  return `${year}-${month}`
}

export function getQuizMonthRange(date: Date = new Date()): {
  start: Date
  end: Date
} {
  const monthKey = getQuizMonthKey(date)
  const year = Number(monthKey.slice(0, 4))
  const month = Number(monthKey.slice(5, 7))
  const nextMonthKey =
    month === 12
      ? `${year + 1}-01`
      : `${year}-${String(month + 1).padStart(2, "0")}`

  return {
    start: new Date(`${monthKey}-01T00:00:00+03:00`),
    end: new Date(`${nextMonthKey}-01T00:00:00+03:00`),
  }
}

function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Pick the same daily set for a member all day, while giving different members
 * a different mix. Selection is deterministic, so it can be recomputed when
 * validating an answer without storing assignments.
 */
export function getDailyQuestions(
  userId: string,
  dateKey: string,
  count: number
): QuizQuestion[] {
  const safeCount = Math.max(0, Math.min(Math.floor(count), QUIZ_QUESTIONS.length))
  if (safeCount === 0) return []

  const pool = [...QUIZ_QUESTIONS]
  const random = mulberry32(hashString(`${userId}:${dateKey}`))

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const current = pool[i]
    pool[i] = pool[j]
    pool[j] = current
  }

  return pool.slice(0, safeCount)
}

export function findQuizQuestion(questionId: string): QuizQuestion | undefined {
  return QUIZ_QUESTIONS.find((question) => question.id === questionId)
}
