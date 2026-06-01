import Link from 'next/link'
import { PlanRationale } from '@/lib/session-engine/plan'

export default function PlanToday({ rationale }: { rationale: PlanRationale }) {
  const { focusDomains, dueCount, countdownDays, weakAreaMode, skipMastered, weakestDomains, targetCompany } = rationale

  const chips: string[] = []
  if (focusDomains.length > 0) chips.push(`🎯 Focus: ${focusDomains.join(', ')}`)
  if (dueCount > 0) chips.push(`🔁 ${dueCount} topic${dueCount > 1 ? 's' : ''} due for review`)
  if (weakAreaMode && weakestDomains.length > 0) chips.push(`💪 Shoring up: ${weakestDomains.join(', ')}`)
  if (skipMastered) chips.push('⏭️ Skipping mastered topics')

  const empty = chips.length === 0 && countdownDays === null && !targetCompany

  return (
    <div
      className="bg-white rounded-3xl p-5"
      style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Your Plan Today</p>
        <Link href="/settings" className="text-xs font-extrabold text-[#FF6B35] hover:underline">
          Customize
        </Link>
      </div>

      {countdownDays !== null && (
        <div
          className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-extrabold"
          style={{ backgroundColor: countdownDays <= 7 ? '#FFEEED' : '#FFF3EE', color: countdownDays <= 7 ? '#E8453C' : '#FF6B35' }}
        >
          🗓️ {countdownDays === 0 ? 'Interview is today — go get it!' : `Interview in ${countdownDays} day${countdownDays > 1 ? 's' : ''}`}
          {targetCompany ? ` · ${targetCompany}` : ''}
        </div>
      )}

      {empty ? (
        <p className="text-sm text-[#777777] font-semibold leading-relaxed">
          Today is a balanced mix across all domains.{' '}
          <Link href="/settings" className="text-[#FF6B35] font-extrabold hover:underline">
            Set a focus
          </Link>{' '}
          to tailor your training.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {chips.map((c, i) => (
            <span
              key={i}
              className="text-xs font-bold text-[#3C3C3C] bg-[#F7F7F7] px-3 py-1.5 rounded-full"
            >
              {c}
            </span>
          ))}
          {chips.length === 0 && countdownDays !== null && (
            <span className="text-xs text-[#777777] font-semibold">Balanced mix across all domains today.</span>
          )}
        </div>
      )}
    </div>
  )
}
