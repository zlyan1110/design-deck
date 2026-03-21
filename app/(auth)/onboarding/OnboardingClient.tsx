'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'

type GoalType = 'interview_prep' | 'skill_up' | 'exploring'
type InterviewTargetLevel = 'junior' | 'mid' | 'senior' | 'staff'
type SelfAssessedLevel = 'beginner' | 'basics' | 'interview_ready' | 'experienced'
type TargetType = 'casual' | 'regular' | 'intense'

const GOALS: { value: GoalType; emoji: string; label: string; desc: string }[] = [
  { value: 'interview_prep', emoji: '🎯', label: 'Interview Prep',  desc: 'Ace my next system design interview' },
  { value: 'skill_up',       emoji: '📈', label: 'Skill Up',        desc: 'Deepen my system design knowledge' },
  { value: 'exploring',      emoji: '🧭', label: 'Exploring',       desc: 'Discover concepts at my own pace' },
]

const INTERVIEW_LEVELS: { value: InterviewTargetLevel; emoji: string; label: string; desc: string }[] = [
  { value: 'junior',  emoji: '🌱', label: 'Junior / L3',   desc: 'SDE I · 0–2 years' },
  { value: 'mid',     emoji: '💼', label: 'Mid / L4',      desc: 'SDE II · 2–5 years' },
  { value: 'senior',  emoji: '🔧', label: 'Senior / L5',   desc: 'Senior SDE · 5+ years' },
  { value: 'staff',   emoji: '🏆', label: 'Staff / L6+',   desc: 'Staff or Principal engineer' },
]

const SELF_LEVELS: { value: SelfAssessedLevel; emoji: string; label: string; desc: string }[] = [
  { value: 'beginner',        emoji: '🌱', label: 'Beginner',         desc: 'Just getting started' },
  { value: 'basics',          emoji: '📚', label: 'Knows the Basics',  desc: 'Familiar with common patterns' },
  { value: 'interview_ready', emoji: '💪', label: 'Interview Ready',   desc: 'Can design most common systems' },
  { value: 'experienced',     emoji: '🏆', label: 'Experienced',       desc: 'Delivered production systems at scale' },
]

const TARGETS: { value: TargetType; emoji: string; label: string; desc: string }[] = [
  { value: 'casual',  emoji: '☕', label: 'Casual',  desc: '1 session/day · ~5 min' },
  { value: 'regular', emoji: '🎯', label: 'Regular', desc: '2 sessions/day · ~10 min' },
  { value: 'intense', emoji: '🔥', label: 'Intense', desc: '3 sessions/day · ~15 min' },
]

function OptionCard({
  emoji, label, desc, onClick, disabled,
}: {
  emoji: string; label: string; desc: string; onClick: () => void; disabled?: boolean
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-4 bg-white rounded-2xl px-4 py-4 text-left disabled:opacity-60"
      style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}
    >
      <span className="text-3xl">{emoji}</span>
      <div>
        <div className="font-extrabold text-[#3C3C3C]">{label}</div>
        <div className="text-sm text-[#777777] mt-0.5">{desc}</div>
      </div>
      <span className="ml-auto text-[#AFAFAF]">›</span>
    </motion.button>
  )
}

const slideIn = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0 },
  exit:    { opacity: 0, x: -40 },
  transition: { duration: 0.2, ease: 'easeOut' as const },
}

export default function OnboardingClient() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [goal, setGoal]               = useState<GoalType | null>(null)
  const [interviewTarget, setInterviewTarget] = useState<InterviewTargetLevel | null>(null)
  const [selfLevel, setSelfLevel]     = useState<SelfAssessedLevel | null>(null)
  const [saving, setSaving] = useState(false)

  const isInterviewPrep = goal === 'interview_prep'

  async function handleComplete(selectedTarget: TargetType) {
    setSaving(true)
    await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal_type: goal,
        self_assessed_level: isInterviewPrep ? null : selfLevel,
        interview_target_level: isInterviewPrep ? interviewTarget : null,
        daily_target: selectedTarget,
      }),
    })
    router.push('/home')
  }

  return (
    <main className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">

        {/* Archie + progress */}
        <div className="flex flex-col items-center gap-3">
          <span className="text-5xl">🦉</span>
          <div className="flex gap-2">
            {[0, 1, 2].map(i => (
              <motion.div
                key={i}
                animate={{ width: i <= step ? 28 : 12, backgroundColor: i <= step ? '#FF6B35' : '#F0F0F0' }}
                transition={{ duration: 0.3 }}
                className="h-2 rounded-full"
                style={{ width: i <= step ? 28 : 12 }}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">

          {step === 0 && (
            <motion.div key="goal" {...slideIn} className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-1">Step 1 of 3</p>
                <h2 className="text-2xl font-black text-[#3C3C3C]">What's your goal?</h2>
              </div>
              <div className="space-y-3">
                {GOALS.map(g => (
                  <OptionCard key={g.value} {...g} onClick={() => { setGoal(g.value); setStep(1) }} />
                ))}
              </div>
            </motion.div>
          )}

          {step === 1 && isInterviewPrep && (
            <motion.div key="interview-level" {...slideIn} className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-1">Step 2 of 3</p>
                <h2 className="text-2xl font-black text-[#3C3C3C]">Which level are you targeting?</h2>
              </div>
              <div className="space-y-3">
                {INTERVIEW_LEVELS.map(l => (
                  <OptionCard key={l.value} {...l} onClick={() => { setInterviewTarget(l.value); setStep(2) }} />
                ))}
              </div>
              <button onClick={() => setStep(0)} className="text-xs text-[#AFAFAF] font-bold underline mx-auto block">
                Back
              </button>
            </motion.div>
          )}

          {step === 1 && !isInterviewPrep && (
            <motion.div key="self-level" {...slideIn} className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-1">Step 2 of 3</p>
                <h2 className="text-2xl font-black text-[#3C3C3C]">Your current level?</h2>
              </div>
              <div className="space-y-3">
                {SELF_LEVELS.map(l => (
                  <OptionCard key={l.value} {...l} onClick={() => { setSelfLevel(l.value); setStep(2) }} />
                ))}
              </div>
              <button onClick={() => setStep(0)} className="text-xs text-[#AFAFAF] font-bold underline mx-auto block">
                Back
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="target" {...slideIn} className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-1">Step 3 of 3</p>
                <h2 className="text-2xl font-black text-[#3C3C3C]">Daily practice goal?</h2>
              </div>
              <div className="space-y-3">
                {TARGETS.map(t => (
                  <OptionCard key={t.value} {...t} onClick={() => handleComplete(t.value)} disabled={saving} />
                ))}
              </div>
              <button onClick={() => setStep(1)} className="text-xs text-[#AFAFAF] font-bold underline mx-auto block">
                Back
              </button>
            </motion.div>
          )}

        </AnimatePresence>

        {saving && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center text-sm font-bold text-[#AFAFAF]"
          >
            🦉 Setting up your deck…
          </motion.p>
        )}
      </div>
    </main>
  )
}
