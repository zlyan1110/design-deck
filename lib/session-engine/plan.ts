import { SupabaseClient } from '@supabase/supabase-js'
import { LevelTag } from '@/lib/types'
import { DOMAINS } from '@/lib/constants'

export type PlanTemplate = 'faang_sprint' | 'breadth_explore' | 'weak_spots' | 'balanced' | 'custom'

export interface UserPlan {
  template: PlanTemplate
  target_company: string | null
  target_role: string | null
  target_level: 'junior' | 'mid' | 'senior' | 'staff' | null
  interview_date: string | null
  focus_domain_slugs: string[]
  weak_area_mode: boolean
  skip_mastered: boolean
  mastered_threshold: number
}

const PLAN_COLUMNS =
  'template, target_company, target_role, target_level, interview_date, focus_domain_slugs, weak_area_mode, skip_mastered, mastered_threshold'

const labelBySlug: Record<string, string> = Object.fromEntries(DOMAINS.map(d => [d.slug, d.label]))

export async function getActivePlan(
  userId: string,
  supabase: SupabaseClient
): Promise<UserPlan | null> {
  const { data } = await supabase
    .from('user_plans')
    .select(PLAN_COLUMNS)
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()
  return (data as UserPlan | null) ?? null
}

// Map a target FAANG level to the question level_tags it unlocks.
const ALLOWED_LEVELS: Record<string, LevelTag[]> = {
  junior: ['universal'],
  mid: ['universal', 'mid'],
  senior: ['universal', 'mid', 'senior'],
  staff: ['universal', 'mid', 'senior', 'staff'],
}

export function allowedLevelsFor(
  plan: UserPlan | null,
  userTargetLevel: string | null | undefined
): LevelTag[] {
  const level = plan?.target_level ?? userTargetLevel ?? ''
  return ALLOWED_LEVELS[level] ?? ['universal', 'mid', 'senior']
}

export interface TopicMeta {
  topicId: string
  domainSlug: string
  mastery: number
  due: boolean
}

/**
 * Selection weight for a topic given the active plan. Higher = more likely to
 * appear in today's session.
 *   base 1 · ×3 if in a focus domain · ×2 if due for review ·
 *   weak-area boost (strong in weak_spots mode, mild otherwise) ·
 *   0 if mastered + not due + skip_mastered is on.
 */
export function scoreTopic(t: TopicMeta, plan: UserPlan | null): number {
  if (plan?.skip_mastered && !t.due && t.mastery >= (plan.mastered_threshold ?? 85)) return 0

  let s = 1
  const focus = plan?.focus_domain_slugs ?? []
  if (focus.length > 0 && focus.includes(t.domainSlug)) s *= 3
  if (t.due) s *= 2

  // Weak-area emphasis: mastery 0 → biggest boost, mastery 100 → none.
  const denom = plan?.weak_area_mode ? 50 : 200
  s *= 1 + (100 - t.mastery) / denom
  return s
}

/** Weighted sampling WITHOUT replacement. Items with weight <= 0 are excluded. */
export function weightedSample<T>(items: { item: T; weight: number }[], n: number): T[] {
  const pool = items.filter(i => i.weight > 0).map(i => ({ ...i }))
  const out: T[] = []
  while (out.length < n && pool.length > 0) {
    const total = pool.reduce((a, b) => a + b.weight, 0)
    let r = Math.random() * total
    let idx = 0
    for (; idx < pool.length - 1; idx++) {
      r -= pool[idx].weight
      if (r <= 0) break
    }
    out.push(pool[idx].item)
    pool.splice(idx, 1)
  }
  return out
}

export interface PlanRationale {
  hasPlan: boolean
  template: PlanTemplate
  focusDomains: string[]
  dueCount: number
  countdownDays: number | null
  weakAreaMode: boolean
  skipMastered: boolean
  weakestDomains: string[]
  targetLevel: string | null
  targetCompany: string | null
}

/** Human-readable summary of what today's session will emphasize. */
export async function getPlanRationale(
  userId: string,
  supabase: SupabaseClient
): Promise<PlanRationale> {
  const plan = await getActivePlan(userId, supabase)
  const today = new Date().toISOString().split('T')[0]

  const { count: dueCount } = await supabase
    .from('user_topic_progress')
    .select('topic_id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .lte('next_review_date', today)

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('radar_scores')
    .eq('user_id', userId)
    .maybeSingle()

  const radar = (profile?.radar_scores ?? {}) as Record<string, number>
  const weakest = Object.entries(radar)
    .filter(([, v]) => v > 0)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2)
    .map(([slug]) => labelBySlug[slug] ?? slug)

  const countdownDays = plan?.interview_date
    ? Math.max(0, Math.ceil((Date.parse(plan.interview_date) - Date.parse(today)) / 86400000))
    : null

  return {
    hasPlan: !!plan,
    template: plan?.template ?? 'balanced',
    focusDomains: (plan?.focus_domain_slugs ?? []).map(s => labelBySlug[s] ?? s),
    dueCount: dueCount ?? 0,
    countdownDays,
    weakAreaMode: plan?.weak_area_mode ?? false,
    skipMastered: plan?.skip_mastered ?? false,
    weakestDomains: weakest,
    targetLevel: plan?.target_level ?? null,
    targetCompany: plan?.target_company ?? null,
  }
}
