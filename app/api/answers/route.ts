import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { calcQuestionXP, calcComboBonus } from '@/lib/session-engine/xp'
import { QuestionType } from '@/lib/types'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { sessionId, questionId, questionOrder, isCorrect, hintsUsed, timeSpentMs, questionType, combo } =
    await request.json() as {
      sessionId: string
      questionId: string
      questionOrder: number
      isCorrect: boolean
      hintsUsed: number
      timeSpentMs: number
      questionType: QuestionType
      combo?: number
    }

  const baseXp = calcQuestionXP(questionType, isCorrect, hintsUsed)
  // Combo bonus only on a non-hint-capped correct answer.
  const comboBonus = isCorrect && hintsUsed < 3 ? calcComboBonus(combo ?? 0) : 0
  const xpEarned = baseXp + comboBonus

  const { error } = await supabase.from('session_answers').insert({
    session_id: sessionId,
    question_id: questionId,
    question_order: questionOrder,
    is_correct: isCorrect,
    hints_used: hintsUsed,
    time_spent_ms: timeSpentMs,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ xpEarned, comboBonus })
}
