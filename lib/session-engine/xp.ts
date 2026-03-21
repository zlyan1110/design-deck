import { QuestionType } from '@/lib/types'

export const SESSION_COMPLETION_BONUS = 25

export function calcQuestionXP(
  type: QuestionType,
  isCorrect: boolean,
  hintsUsed: number
): number {
  // Hint level 3 used caps XP at 5
  if (hintsUsed >= 3) return 5

  switch (type) {
    case 'concept':
      return 30 // always 30 regardless of which button
    case 'duel':
      return isCorrect ? 50 : 10
    case 'ordering':
      return isCorrect ? 75 : 10
    case 'matching':
      return isCorrect ? 75 : 40
    case 'mcq':
      return isCorrect ? 50 : 10
    default:
      return 10
  }
}

const XP_THRESHOLDS = [0, 500, 2000, 5000, 12000, 25000, 50000]

export function calcLevel(totalXp: number): number {
  let level = 1
  for (let i = 0; i < XP_THRESHOLDS.length; i++) {
    if (totalXp >= XP_THRESHOLDS[i]) level = i + 1
  }
  return level
}
