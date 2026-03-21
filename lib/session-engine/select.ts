import { SupabaseClient } from '@supabase/supabase-js'
import { Question, LevelTag } from '@/lib/types'

const SESSION_SIZE = 8
const MAX_SR_QUESTIONS = 4 // max from spaced repetition (due topics)

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickRandom<T>(arr: T[]): T | null {
  if (!arr.length) return null
  return arr[Math.floor(Math.random() * arr.length)]
}

function difficultyScore(q: Question): number {
  const typeScore: Record<string, number> = { concept: 0, matching: 1, duel: 2, ordering: 3, mcq: 2 }
  const levelScore: Record<LevelTag, number> = { universal: 0, mid: 1, senior: 2, staff: 3 }
  return (typeScore[q.question_type] ?? 0) + levelScore[q.level_tag]
}

// Map user's interview_target_level to allowed question level_tags
const ALLOWED_LEVELS: Record<string, LevelTag[]> = {
  junior: ['universal'],
  mid:    ['universal', 'mid'],
  senior: ['universal', 'mid', 'senior'],
  staff:  ['universal', 'mid', 'senior', 'staff'],
}

// Peak-End rule: easy start → challenging middle → easy end
function arrangeForSession(questions: Question[]): Question[] {
  if (questions.length <= 2) return questions

  const sorted = [...questions].sort((a, b) => difficultyScore(a) - difficultyScore(b))
  const first = sorted.shift()!  // easiest (warm-up)
  const last = sorted.shift()!   // second easiest (easy closer)
  return [first, ...shuffle(sorted), last]
}

export async function selectSessionQuestions(
  userId: string,
  supabase: SupabaseClient
): Promise<Question[]> {
  const today = new Date().toISOString().split('T')[0]

  // Get topic IDs due for spaced repetition review
  const { data: dueProgress } = await supabase
    .from('user_topic_progress')
    .select('topic_id')
    .eq('user_id', userId)
    .lte('next_review_date', today)

  const dueTopicIds = new Set<string>(
    dueProgress?.map((p: { topic_id: string }) => p.topic_id) ?? []
  )

  // Get user's target level to filter question difficulty
  const { data: userData } = await supabase
    .from('users')
    .select('interview_target_level')
    .eq('id', userId)
    .single()

  const allowedLevels = ALLOWED_LEVELS[userData?.interview_target_level ?? '']
    ?? ['universal', 'mid', 'senior'] // default for non-interview-prep users

  // Get all active questions filtered by allowed level tags
  const { data: rawQuestions, error } = await supabase
    .from('questions')
    .select('*')
    .eq('is_active', true)
    .in('level_tag', allowedLevels)

  if (error || !rawQuestions || rawQuestions.length === 0) return []

  const allQuestions = rawQuestions as Question[]

  // Group by topic
  const byTopic = new Map<string, Question[]>()
  for (const q of allQuestions) {
    if (!byTopic.has(q.topic_id)) byTopic.set(q.topic_id, [])
    byTopic.get(q.topic_id)!.push(q)
  }

  const allTopicIds = [...byTopic.keys()]
  const dueTopics = shuffle(allTopicIds.filter(id => dueTopicIds.has(id)))
  const newTopics = shuffle(allTopicIds.filter(id => !dueTopicIds.has(id)))

  const selected: Question[] = []
  const usedTopics = new Set<string>()

  function pickFromTopic(topicId: string) {
    if (usedTopics.has(topicId)) return
    const pool = byTopic.get(topicId) ?? []
    const picked = pickRandom(pool)
    if (picked) {
      selected.push(picked)
      usedTopics.add(topicId)
    }
  }

  // 1. SR review: due topics (up to ~40% = 3-4 questions)
  for (const topicId of dueTopics) {
    if (selected.length >= MAX_SR_QUESTIONS) break
    pickFromTopic(topicId)
  }

  // 2. New / unseen topics
  for (const topicId of newTopics) {
    if (selected.length >= SESSION_SIZE) break
    pickFromTopic(topicId)
  }

  // 3. If still under 8, allow re-use of due topics
  for (const topicId of dueTopics) {
    if (selected.length >= SESSION_SIZE) break
    if (!usedTopics.has(topicId)) pickFromTopic(topicId)
  }

  // 4. Last resort: pick any question to fill
  if (selected.length < SESSION_SIZE) {
    const usedIds = new Set(selected.map(q => q.id))
    const remaining = shuffle(allQuestions.filter(q => !usedIds.has(q.id)))
    for (const q of remaining) {
      if (selected.length >= SESSION_SIZE) break
      selected.push(q)
    }
  }

  return arrangeForSession(selected)
}
