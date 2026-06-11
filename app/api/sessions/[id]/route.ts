import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SESSION_COMPLETION_BONUS, calcLevel } from '@/lib/session-engine/xp'
import { updateTopicProgress } from '@/lib/session-engine/sr'
import { DAILY_TARGET_SESSIONS, type DailyTarget } from '@/lib/constants'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { questionsCorrect, xpEarned, clientDate, tzOffsetMinutes } = await request.json()
  const totalXp = xpEarned + SESSION_COMPLETION_BONUS

  // Streak is computed against the user's LOCAL calendar date. The client sends
  // its local YYYY-MM-DD; fall back to UTC only if it's missing/malformed.
  const today =
    typeof clientDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(clientDate)
      ? clientDate
      : new Date().toISOString().split('T')[0]
  const prevDay = new Date(`${today}T00:00:00Z`)
  prevDay.setUTCDate(prevDay.getUTCDate() - 1)
  const yesterdayStr = prevDay.toISOString().split('T')[0]

  // The user's local calendar day expressed as a UTC window, so we can count how
  // many sessions they've completed "today" regardless of timezone.
  const tzOffset = typeof tzOffsetMinutes === 'number' ? tzOffsetMinutes : 0
  const localMidnightUtcMs = Date.parse(`${today}T00:00:00Z`) + tzOffset * 60000
  const dayStart = new Date(localMidnightUtcMs).toISOString()
  const dayEnd = new Date(localMidnightUtcMs + 24 * 60 * 60 * 1000).toISOString()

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
    .select('total_xp, current_streak, longest_streak, streak_last_date, daily_target')
    .eq('id', user.id)
    .single()

  let dailyGoalMet = false
  let sessionsToday = 1
  let target = 1

  if (userData) {
    const newTotalXp = (userData.total_xp ?? 0) + totalXp
    const lastDate = userData.streak_last_date

    // Count this user's sessions completed within today's local-day window.
    const { count } = await supabase
      .from('sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)
      .gte('completed_at', dayStart)
      .lt('completed_at', dayEnd)

    sessionsToday = count ?? 1
    target = DAILY_TARGET_SESSIONS[(userData.daily_target ?? 'casual') as DailyTarget] ?? 1
    dailyGoalMet = sessionsToday >= target

    // XP/level always advance; the streak only advances when the DAILY GOAL is
    // hit for the first time today (gated by daily_target).
    const update: Record<string, unknown> = {
      total_xp: newTotalXp,
      current_level: calcLevel(newTotalXp),
    }
    if (dailyGoalMet && lastDate !== today) {
      const newStreak = lastDate === yesterdayStr ? (userData.current_streak ?? 0) + 1 : 1
      update.current_streak = newStreak
      update.longest_streak = Math.max(newStreak, userData.longest_streak ?? 0)
      update.streak_last_date = today
    }

    await supabase.from('users').update(update).eq('id', user.id)
  }

  // Update spaced repetition progress per topic
  await updateTopicProgress(user.id, id, supabase)

  return NextResponse.json({
    ok: true,
    bonusXp: SESSION_COMPLETION_BONUS,
    dailyGoalMet,
    sessionsToday,
    target,
  })
}
