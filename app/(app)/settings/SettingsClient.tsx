'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type GoalType = 'interview_prep' | 'skill_up' | 'exploring'
type InterviewTargetLevel = 'junior' | 'mid' | 'senior' | 'staff'
type SelfAssessedLevel = 'beginner' | 'basics' | 'interview_ready' | 'experienced'
type DailyTarget = 'casual' | 'regular' | 'intense'

const GOALS: { value: GoalType; emoji: string; label: string; desc: string }[] = [
  { value: 'interview_prep', emoji: '🎯', label: 'Interview Prep', desc: 'Ace my next system design interview' },
  { value: 'skill_up', emoji: '📈', label: 'Skill Up', desc: 'Deepen my system design knowledge' },
  { value: 'exploring', emoji: '🧭', label: 'Exploring', desc: 'Discover concepts at my own pace' },
]

const INTERVIEW_LEVELS: { value: InterviewTargetLevel; emoji: string; label: string; desc: string }[] = [
  { value: 'junior', emoji: '🌱', label: 'Junior / L3', desc: 'SDE I · 0–2 years' },
  { value: 'mid', emoji: '💼', label: 'Mid / L4', desc: 'SDE II · 2–5 years' },
  { value: 'senior', emoji: '🔧', label: 'Senior / L5', desc: 'Senior SDE · 5+ years' },
  { value: 'staff', emoji: '🏆', label: 'Staff / L6+', desc: 'Staff or Principal engineer' },
]

const SELF_LEVELS: { value: SelfAssessedLevel; emoji: string; label: string; desc: string }[] = [
  { value: 'beginner', emoji: '🌱', label: 'Beginner', desc: 'Just getting started' },
  { value: 'basics', emoji: '📚', label: 'Knows the Basics', desc: 'Familiar with common patterns' },
  { value: 'interview_ready', emoji: '💪', label: 'Interview Ready', desc: 'Can design most common systems' },
  { value: 'experienced', emoji: '🏆', label: 'Experienced', desc: 'Delivered production systems at scale' },
]

const TARGETS: { value: DailyTarget; emoji: string; label: string; desc: string }[] = [
  { value: 'casual', emoji: '☕', label: 'Casual', desc: '1 session/day · ~5 min' },
  { value: 'regular', emoji: '🎯', label: 'Regular', desc: '2 sessions/day · ~10 min' },
  { value: 'intense', emoji: '🔥', label: 'Intense', desc: '3 sessions/day · ~15 min' },
]

function SelectableCard({
  emoji, label, desc, selected, onClick,
}: {
  emoji: string; label: string; desc: string; selected: boolean; onClick: () => void
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`w-full flex items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors ${
        selected
          ? 'bg-[#FFF3EE] ring-2 ring-[#FF6B35]'
          : 'bg-white'
      }`}
      style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}
    >
      <span className="text-3xl">{emoji}</span>
      <div>
        <div className={`font-extrabold ${selected ? 'text-[#FF6B35]' : 'text-[#3C3C3C]'}`}>{label}</div>
        <div className="text-sm text-[#777777] mt-0.5">{desc}</div>
      </div>
      {selected && <span className="ml-auto text-[#FF6B35] text-lg">✓</span>}
    </motion.button>
  )
}

interface SettingsClientProps {
  email: string
  displayName: string
  goalType: string
  interviewTargetLevel: string | null
  selfAssessedLevel: string | null
  dailyTarget: string
}

export default function SettingsClient({
  email, displayName, goalType, interviewTargetLevel, selfAssessedLevel, dailyTarget,
}: SettingsClientProps) {
  const router = useRouter()

  const [name, setName] = useState(displayName)
  const [goal, setGoal] = useState<GoalType>(goalType as GoalType)
  const [interviewLevel, setInterviewLevel] = useState<InterviewTargetLevel | null>(
    interviewTargetLevel as InterviewTargetLevel | null
  )
  const [selfLevel, setSelfLevel] = useState<SelfAssessedLevel | null>(
    selfAssessedLevel as SelfAssessedLevel | null
  )
  const [target, setTarget] = useState<DailyTarget>(dailyTarget as DailyTarget)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const isInterviewPrep = goal === 'interview_prep'

  const isDirty =
    name !== displayName ||
    goal !== goalType ||
    interviewLevel !== interviewTargetLevel ||
    selfLevel !== selfAssessedLevel ||
    target !== dailyTarget

  function handleGoalChange(newGoal: GoalType) {
    setGoal(newGoal)
    if (newGoal === 'interview_prep') {
      setSelfLevel(null)
    } else {
      setInterviewLevel(null)
    }
  }

  async function handleSave() {
    setSaving(true)
    setSaved(false)
    setSaveError(false)
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: name,
          goal_type: goal,
          self_assessed_level: isInterviewPrep ? null : selfLevel,
          interview_target_level: isInterviewPrep ? interviewLevel : null,
          daily_target: target,
        }),
      })
      setSaving(false)
      if (res.ok) {
        setSaved(true)
        setTimeout(() => router.push('/profile'), 600)
      } else {
        setSaveError(true)
      }
    } catch {
      setSaving(false)
      setSaveError(true)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#FAFAFA] border-b border-[#F0F0F0]">
        <div className="max-w-lg mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/profile" className="text-[#777777] hover:text-[#3C3C3C] transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-xl font-black text-[#3C3C3C]">Settings</h1>
        </div>
      </div>

      <main className="max-w-lg mx-auto px-6 py-6 pb-32 space-y-8">

        {/* Display Name */}
        <section className="space-y-3">
          <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Display Name</p>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={email.split('@')[0]}
            maxLength={50}
            className="w-full bg-white rounded-2xl px-4 py-4 text-[#3C3C3C] font-bold placeholder:text-[#CFCFCF] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] transition-shadow"
            style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}
          />
        </section>

        {/* Goal */}
        <section className="space-y-3">
          <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Goal</p>
          <div className="space-y-3">
            {GOALS.map(g => (
              <SelectableCard
                key={g.value}
                {...g}
                selected={goal === g.value}
                onClick={() => handleGoalChange(g.value)}
              />
            ))}
          </div>
        </section>

        {/* Level */}
        <section className="space-y-3">
          <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">
            {isInterviewPrep ? 'Target Level' : 'Current Level'}
          </p>
          <div className="space-y-3">
            {isInterviewPrep
              ? INTERVIEW_LEVELS.map(l => (
                  <SelectableCard
                    key={l.value}
                    {...l}
                    selected={interviewLevel === l.value}
                    onClick={() => setInterviewLevel(l.value)}
                  />
                ))
              : SELF_LEVELS.map(l => (
                  <SelectableCard
                    key={l.value}
                    {...l}
                    selected={selfLevel === l.value}
                    onClick={() => setSelfLevel(l.value)}
                  />
                ))}
          </div>
        </section>

        {/* Daily Target */}
        <section className="space-y-3">
          <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Daily Goal</p>
          <div className="space-y-3">
            {TARGETS.map(t => (
              <SelectableCard
                key={t.value}
                {...t}
                selected={target === t.value}
                onClick={() => setTarget(t.value)}
              />
            ))}
          </div>
        </section>

      </main>

      {/* Fixed save button */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#FAFAFA] border-t border-[#F0F0F0] p-4">
        <div className="max-w-lg mx-auto">
          <motion.button
            whileTap={isDirty && !saving ? { scale: 0.97 } : undefined}
            onClick={handleSave}
            disabled={!isDirty || saving}
            className={`w-full py-4 rounded-2xl font-black text-lg transition-all ${
              isDirty && !saving
                ? 'bg-[#FF6B35] text-white shadow-lg'
                : 'bg-[#F0F0F0] text-[#CFCFCF]'
            }`}
          >
            {saving ? 'Saving...' : saved ? 'Saved!' : saveError ? 'Save failed — tap to retry' : 'Save Changes'}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
