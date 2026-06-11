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
    case 'wireup':
      return isCorrect ? 75 : 15
    case 'failure':
      return isCorrect ? 75 : 15
    default:
      return 10
  }
}

/**
 * Bonus XP for a within-session correct-answer combo. `combo` is the number of
 * consecutive correct answers INCLUDING the current one. Kicks in at 3 in a row
 * and ramps: 3→+5, 4→+10, 5→+15, 6→+20, 7+→+25 (capped).
 */
export function calcComboBonus(combo: number): number {
  if (combo < 3) return 0
  return Math.min((combo - 2) * 5, 25)
}

const XP_THRESHOLDS = [0, 500, 2000, 5000, 12000, 25000, 50000]

export function calcLevel(totalXp: number): number {
  let level = 1
  for (let i = 0; i < XP_THRESHOLDS.length; i++) {
    if (totalXp >= XP_THRESHOLDS[i]) level = i + 1
  }
  return level
}
