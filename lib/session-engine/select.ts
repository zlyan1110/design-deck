import { SupabaseClient } from '@supabase/supabase-js'
import { Question, LevelTag } from '@/lib/types'
import {
  getActivePlan, allowedLevelsFor, scoreTopic, weightedSample, TopicMeta,
} from './plan'

const SESSION_SIZE = 8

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
  const typeScore: Record<string, number> = { concept: 0, matching: 1, duel: 2, ordering: 3, mcq: 2, wireup: 4, failure: 4 }
  const levelScore: Record<LevelTag, number> = { universal: 0, mid: 1, senior: 2, staff: 3 }
  return (typeScore[q.question_type] ?? 0) + levelScore[q.level_tag]
}

// Peak-End rule: easy start → challenging middle → easy end
function arrangeForSession(questions: Question[]): Question[] {
  if (questions.length <= 2) return questions
  const sorted = [...questions].sort((a, b) => difficultyScore(a) - difficultyScore(b))
  const first = sorted.shift()!  // easiest (warm-up)
  const last = sorted.shift()!   // second easiest (easy closer)
  return [first, ...shuffle(sorted), last]
}

function domainSlugFromRow(row: { domains: unknown }): string | undefined {
  const d = row.domains as { slug: string } | { slug: string }[] | null
  if (Array.isArray(d)) return d[0]?.slug
  return d?.slug
}

/**
 * Plan-driven session selection. Topics are scored by the user's active training
 * plan (focus domains, weak-area emphasis, mastered skipping, SR due-ness) and
 * weighted-sampled; one question is drawn per chosen topic, then arranged by the
 * Peak-End rule. With no plan, behaves as a balanced mix with a mild weak-area tilt.
 */
export async function selectSessionQuestions(
  userId: string,
  supabase: SupabaseClient
): Promise<Question[]> {
  const today = new Date().toISOString().split('T')[0]
  const plan = await getActivePlan(userId, supabase)

  // Per-topic mastery + due-ness
  const { data: progressRows } = await supabase
    .from('user_topic_progress')
    .select('topic_id, mastery_score, next_review_date')
    .eq('user_id', userId)

  const masteryByTopic = new Map<string, number>()
  const dueTopicIds = new Set<string>()
  for (const p of progressRows ?? []) {
    masteryByTopic.set(p.topic_id, p.mastery_score ?? 0)
    if (p.next_review_date && p.next_review_date <= today) dueTopicIds.add(p.topic_id)
  }

  // topic_id → domain slug (for focus-domain weighting)
  const { data: topicRows } = await supabase
    .from('topics')
    .select('id, domains!domain_id(slug)')
  const domainByTopic = new Map<string, string>()
  for (const row of topicRows ?? []) {
    const slug = domainSlugFromRow(row as { domains: unknown })
    if (slug) domainByTopic.set((row as { id: string }).id, slug)
  }

  // Allowed difficulty: plan target_level overrides the onboarding target.
  const { data: userData } = await supabase
    .from('users')
    .select('interview_target_level')
    .eq('id', userId)
    .single()
  const allowedLevels = allowedLevelsFor(plan, userData?.interview_target_level)

  const { data: rawQuestions, error } = await supabase
    .from('questions')
    .select('*')
    .eq('is_active', true)
    .in('level_tag', allowedLevels)

  if (error || !rawQuestions || rawQuestions.length === 0) return []
  const allQuestions = rawQuestions as Question[]

  // Group questions by topic
  const byTopic = new Map<string, Question[]>()
  for (const q of allQuestions) {
    if (!byTopic.has(q.topic_id)) byTopic.set(q.topic_id, [])
    byTopic.get(q.topic_id)!.push(q)
  }

  // Score every topic that has questions, then weighted-sample distinct topics.
  const weighted = [...byTopic.keys()].map(topicId => {
    const meta: TopicMeta = {
      topicId,
      domainSlug: domainByTopic.get(topicId) ?? '',
      mastery: masteryByTopic.get(topicId) ?? 0,
      due: dueTopicIds.has(topicId),
    }
    return { item: topicId, weight: scoreTopic(meta, plan) }
  })

  const chosenTopics = weightedSample(weighted, SESSION_SIZE)

  // If skip_mastered zeroed out too many topics, backfill with any remaining.
  if (chosenTopics.length < SESSION_SIZE) {
    const chosen = new Set(chosenTopics)
    for (const t of shuffle([...byTopic.keys()].filter(t => !chosen.has(t)))) {
      if (chosenTopics.length >= SESSION_SIZE) break
      chosenTopics.push(t)
    }
  }

  // One question per chosen topic
  const selected: Question[] = []
  const usedTopics = new Set<string>()
  for (const topicId of chosenTopics) {
    if (usedTopics.has(topicId)) continue
    const picked = pickRandom(byTopic.get(topicId) ?? [])
    if (picked) {
      selected.push(picked)
      usedTopics.add(topicId)
    }
  }

  // Fewer topics than SESSION_SIZE → fill from remaining questions
  if (selected.length < SESSION_SIZE) {
    const usedIds = new Set(selected.map(q => q.id))
    for (const q of shuffle(allQuestions.filter(q => !usedIds.has(q.id)))) {
      if (selected.length >= SESSION_SIZE) break
      selected.push(q)
    }
  }

  return arrangeForSession(selected)
}
