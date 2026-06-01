'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  GOALS, INTERVIEW_LEVELS, SELF_LEVELS, TARGETS, DOMAINS,
  type GoalType, type InterviewTargetLevel, type SelfAssessedLevel, type DailyTarget,
} from '@/lib/constants'
import type { UserPlan } from '@/lib/session-engine/plan'

function Toggle({ label, desc, on, onToggle }: { label: string; desc: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 text-left"
      style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}
    >
      <div className="flex-1">
        <div className="font-extrabold text-[#3C3C3C] text-sm">{label}</div>
        <div className="text-xs text-[#777777] mt-0.5">{desc}</div>
      </div>
      <span
        className="w-11 h-6 rounded-full flex items-center px-0.5 transition-colors flex-shrink-0"
        style={{ backgroundColor: on ? '#58CC02' : '#E0E0E0' }}
      >
        <motion.span
          layout
          className="w-5 h-5 rounded-full bg-white"
          style={{ marginLeft: on ? 'auto' : 0, boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}
        />
      </span>
    </button>
  )
}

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
  plan: UserPlan | null
}

export default function SettingsClient({
  email, displayName, goalType, interviewTargetLevel, selfAssessedLevel, dailyTarget, plan,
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

  // Training plan state
  const initialFocus = plan?.focus_domain_slugs ?? []
  const [focusDomains, setFocusDomains] = useState<string[]>(initialFocus)
  const [weakAreaMode, setWeakAreaMode] = useState(plan?.weak_area_mode ?? false)
  const [skipMastered, setSkipMastered] = useState(plan?.skip_mastered ?? false)
  const [targetCompany, setTargetCompany] = useState(plan?.target_company ?? '')
  const [interviewDate, setInterviewDate] = useState(plan?.interview_date ?? '')

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const isInterviewPrep = goal === 'interview_prep'

  const userDirty =
    name !== displayName ||
    goal !== goalType ||
    interviewLevel !== interviewTargetLevel ||
    selfLevel !== selfAssessedLevel ||
    target !== dailyTarget

  const planDirty =
    JSON.stringify([...focusDomains].sort()) !== JSON.stringify([...initialFocus].sort()) ||
    weakAreaMode !== (plan?.weak_area_mode ?? false) ||
    skipMastered !== (plan?.skip_mastered ?? false) ||
    (targetCompany || '') !== (plan?.target_company ?? '') ||
    (interviewDate || '') !== (plan?.interview_date ?? '')

  const isDirty = userDirty || planDirty

  function toggleFocus(slug: string) {
    setFocusDomains(prev => (prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]))
  }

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
      const reqs: Promise<Response>[] = []
      if (userDirty) {
        reqs.push(fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: name,
            goal_type: goal,
            self_assessed_level: isInterviewPrep ? null : selfLevel,
            interview_target_level: isInterviewPrep ? interviewLevel : null,
            daily_target: target,
          }),
        }))
      }
      if (planDirty) {
        const hasCustomization = focusDomains.length > 0 || weakAreaMode || skipMastered || !!interviewDate
        reqs.push(fetch('/api/plan', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            template: weakAreaMode ? 'weak_spots' : hasCustomization ? 'custom' : 'balanced',
            focus_domain_slugs: focusDomains,
            weak_area_mode: weakAreaMode,
            skip_mastered: skipMastered,
            target_company: targetCompany || null,
            interview_date: interviewDate || null,
          }),
        }))
      }
      const results = await Promise.all(reqs)
      setSaving(false)
      if (results.every(r => r.ok)) {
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

        {/* Training Plan */}
        <section className="space-y-3">
          <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Training Plan</p>

          {/* Focus domains */}
          <div className="bg-white rounded-2xl p-4" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}>
            <p className="font-extrabold text-[#3C3C3C] text-sm mb-1">Focus areas</p>
            <p className="text-xs text-[#777777] mb-3">Tap domains to weight your daily sessions toward them. None selected = balanced mix.</p>
            <div className="flex flex-wrap gap-2">
              {DOMAINS.map(d => {
                const on = focusDomains.includes(d.slug)
                return (
                  <button
                    key={d.slug}
                    onClick={() => toggleFocus(d.slug)}
                    className="text-xs font-extrabold px-3 py-1.5 rounded-full border-2 transition-colors"
                    style={{
                      backgroundColor: on ? '#FFF3EE' : '#FFFFFF',
                      borderColor: on ? '#FF6B35' : '#F0F0F0',
                      color: on ? '#FF6B35' : '#777777',
                    }}
                  >
                    {on ? '✓ ' : ''}{d.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Interview date + company */}
          <div className="bg-white rounded-2xl p-4 space-y-3" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.07)' }}>
            <div>
              <label className="font-extrabold text-[#3C3C3C] text-sm">Interview date <span className="text-[#AFAFAF] font-bold">(optional)</span></label>
              <input
                type="date"
                value={interviewDate ?? ''}
                onChange={e => setInterviewDate(e.target.value)}
                className="mt-2 w-full bg-[#F7F7F7] rounded-xl px-3 py-2.5 text-[#3C3C3C] font-bold focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              />
            </div>
            <div>
              <label className="font-extrabold text-[#3C3C3C] text-sm">Target company <span className="text-[#AFAFAF] font-bold">(optional)</span></label>
              <input
                type="text"
                value={targetCompany ?? ''}
                onChange={e => setTargetCompany(e.target.value)}
                placeholder="e.g. Google, Meta…"
                maxLength={40}
                className="mt-2 w-full bg-[#F7F7F7] rounded-xl px-3 py-2.5 text-[#3C3C3C] font-bold placeholder:text-[#CFCFCF] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              />
            </div>
          </div>

          <Toggle
            label="Weak-area mode"
            desc="Heavily prioritize topics with low mastery scores"
            on={weakAreaMode}
            onToggle={() => setWeakAreaMode(v => !v)}
          />
          <Toggle
            label="Skip mastered topics"
            desc="Stop showing topics you've mastered (until they're due for review)"
            on={skipMastered}
            onToggle={() => setSkipMastered(v => !v)}
          />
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
