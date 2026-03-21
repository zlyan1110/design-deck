import { SupabaseClient } from '@supabase/supabase-js'

const MAX_INTERVAL = 30

interface ExistingProgress {
  mastery_score: number
  interval_days: number
  times_reviewed: number
}

function nextInterval(current: number, accuracy: number): number {
  if (accuracy >= 1.0) return Math.min(current * 2.5, MAX_INTERVAL)
  if (accuracy >= 0.5) return Math.min(current * 1.5, MAX_INTERVAL)
  return 1
}

function masteryDelta(accuracy: number): number {
  if (accuracy >= 1.0) return 12
  if (accuracy >= 0.5) return 5
  return -10
}

export async function updateTopicProgress(
  userId: string,
  sessionId: string,
  supabase: SupabaseClient
) {
  // Load all answers for this session, with their question's topic_id
  const { data: answers } = await supabase
    .from('session_answers')
    .select('is_correct, questions!question_id(topic_id)')
    .eq('session_id', sessionId)

  if (!answers || answers.length === 0) return

  // Group by topic
  const topicStats = new Map<string, { correct: number; total: number }>()
  for (const answer of answers) {
    const q = answer.questions as unknown as { topic_id: string } | null
    const topicId = Array.isArray(q) ? (q[0] as { topic_id: string } | undefined)?.topic_id : q?.topic_id
    if (!topicId) continue
    const s = topicStats.get(topicId) ?? { correct: 0, total: 0 }
    s.total++
    if (answer.is_correct) s.correct++
    topicStats.set(topicId, s)
  }

  const topicIds = [...topicStats.keys()]
  if (topicIds.length === 0) return

  // Load existing progress rows
  const { data: existing } = await supabase
    .from('user_topic_progress')
    .select('topic_id, mastery_score, interval_days, times_reviewed')
    .eq('user_id', userId)
    .in('topic_id', topicIds)

  const existingMap = new Map<string, ExistingProgress>(
    (existing ?? []).map(r => [
      r.topic_id,
      { mastery_score: r.mastery_score, interval_days: r.interval_days, times_reviewed: r.times_reviewed },
    ])
  )

  const now = new Date()

  const upserts = topicIds.map(topicId => {
    const stats = topicStats.get(topicId)!
    const accuracy = stats.correct / stats.total
    const cur = existingMap.get(topicId) ?? { mastery_score: 0, interval_days: 1, times_reviewed: 0 }

    const newInterval = nextInterval(cur.interval_days, accuracy)
    const newMastery = Math.min(100, Math.max(0, cur.mastery_score + masteryDelta(accuracy)))

    const nextReview = new Date(now)
    nextReview.setDate(nextReview.getDate() + Math.round(newInterval))

    return {
      user_id: userId,
      topic_id: topicId,
      mastery_score: newMastery,
      interval_days: newInterval,
      next_review_date: nextReview.toISOString().split('T')[0],
      times_reviewed: cur.times_reviewed + 1,
      last_reviewed_at: now.toISOString(),
    }
  })

  await supabase
    .from('user_topic_progress')
    .upsert(upserts, { onConflict: 'user_id,topic_id' })
}
