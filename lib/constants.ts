// Shared, canonical app constants. Centralized here so onboarding, settings,
// the radar chart, and (future) training-plan UI all read from one source of truth.

export type GoalType = 'interview_prep' | 'skill_up' | 'exploring'
export type InterviewTargetLevel = 'junior' | 'mid' | 'senior' | 'staff'
export type SelfAssessedLevel = 'beginner' | 'basics' | 'interview_ready' | 'experienced'
export type DailyTarget = 'casual' | 'regular' | 'intense'

export interface Option<T extends string> {
  value: T
  emoji: string
  label: string
  desc: string
}

/**
 * The 8 content domains. `slug` MUST match `domains.slug` in the database
 * (and `domain_slug` in data/*.json). `radar_scores` is keyed by this slug.
 */
export const DOMAINS: { slug: string; label: string }[] = [
  { slug: 'caching',                label: 'Caching' },
  { slug: 'databases-storage',      label: 'Databases' },
  { slug: 'networking-apis',        label: 'Networking' },
  { slug: 'messaging-streaming',    label: 'Messaging' },
  { slug: 'scalability-patterns',   label: 'Scalability' },
  { slug: 'system-design-classics', label: 'Classics' },
  { slug: 'distributed-systems',    label: 'Distributed' },
  { slug: 'cloud-infrastructure',   label: 'Cloud' },
]

export const GOALS: Option<GoalType>[] = [
  { value: 'interview_prep', emoji: '🎯', label: 'Interview Prep', desc: 'Ace my next system design interview' },
  { value: 'skill_up',       emoji: '📈', label: 'Skill Up',       desc: 'Deepen my system design knowledge' },
  { value: 'exploring',      emoji: '🧭', label: 'Exploring',      desc: 'Discover concepts at my own pace' },
]

export const INTERVIEW_LEVELS: Option<InterviewTargetLevel>[] = [
  { value: 'junior', emoji: '🌱', label: 'Junior / L3', desc: 'SDE I · 0–2 years' },
  { value: 'mid',    emoji: '💼', label: 'Mid / L4',    desc: 'SDE II · 2–5 years' },
  { value: 'senior', emoji: '🔧', label: 'Senior / L5', desc: 'Senior SDE · 5+ years' },
  { value: 'staff',  emoji: '🏆', label: 'Staff / L6+', desc: 'Staff or Principal engineer' },
]

export const SELF_LEVELS: Option<SelfAssessedLevel>[] = [
  { value: 'beginner',        emoji: '🌱', label: 'Beginner',        desc: 'Just getting started' },
  { value: 'basics',          emoji: '📚', label: 'Knows the Basics', desc: 'Familiar with common patterns' },
  { value: 'interview_ready', emoji: '💪', label: 'Interview Ready',  desc: 'Can design most common systems' },
  { value: 'experienced',     emoji: '🏆', label: 'Experienced',      desc: 'Delivered production systems at scale' },
]

export const TARGETS: Option<DailyTarget>[] = [
  { value: 'casual',  emoji: '☕', label: 'Casual',  desc: '1 session/day · ~5 min' },
  { value: 'regular', emoji: '🎯', label: 'Regular', desc: '2 sessions/day · ~10 min' },
  { value: 'intense', emoji: '🔥', label: 'Intense', desc: '3 sessions/day · ~15 min' },
]

/** Daily session target → number of sessions/day required to keep the streak. */
export const DAILY_TARGET_SESSIONS: Record<DailyTarget, number> = {
  casual: 1,
  regular: 2,
  intense: 3,
}
