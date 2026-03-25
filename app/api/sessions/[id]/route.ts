import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SESSION_COMPLETION_BONUS, calcLevel } from '@/lib/session-engine/xp'
import { updateTopicProgress } from '@/lib/session-engine/sr'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { questionsCorrect, xpEarned } = await request.json()
  const totalXp = xpEarned + SESSION_COMPLETION_BONUS

  const { error: sessionError } = await supabase
    .from('sessions')
    .update({
      questions_correct: questionsCorrect,
      xp_earned: totalXp,
      completed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (sessionError) return NextResponse.json({ error: sessionError.message }, { status: 500 })

  // Update user XP, level, streak
  const { data: userData } = await supabase
    .from('users')
    .select('total_xp, current_streak, longest_streak, streak_last_date')
    .eq('id', user.id)
    .single()

  if (userData) {
    const newTotalXp = (userData.total_xp ?? 0) + totalXp
    const today = new Date().toISOString().split('T')[0]
    const lastDate = userData.streak_last_date

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    let newStreak = userData.current_streak ?? 0
    if (lastDate === today) {
      // already completed today — no change
    } else if (lastDate === yesterdayStr) {
      newStreak += 1
    } else {
      newStreak = 1
    }

    await supabase
      .from('users')
      .update({
        total_xp: newTotalXp,
        current_level: calcLevel(newTotalXp),
        current_streak: newStreak,
        longest_streak: Math.max(newStreak, userData.longest_streak ?? 0),
        streak_last_date: today,
      })
      .eq('id', user.id)
  }

  // Update spaced repetition progress per topic
  await updateTopicProgress(user.id, id, supabase)

  return NextResponse.json({ ok: true, bonusXp: SESSION_COMPLETION_BONUS })
}
