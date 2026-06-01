'use client'

import { motion } from 'framer-motion'
import { DAILY_TARGET_SESSIONS, type DailyTarget } from '@/lib/constants'

interface Props {
  dailyTarget: string
  /** ISO timestamps of recently completed sessions (used to count today's). */
  completedAt: string[]
  streak: number
}

/**
 * Shows progress toward the user's daily session goal. Counts sessions completed
 * on the user's LOCAL calendar date (the server only knows UTC), so it stays
 * consistent with the timezone-aware streak logic.
 */
export default function DailyGoal({ dailyTarget, completedAt, streak }: Props) {
  const target = DAILY_TARGET_SESSIONS[dailyTarget as DailyTarget] ?? 1
  const todayStr = new Date().toLocaleDateString('en-CA')
  const doneToday = completedAt.filter(
    iso => iso && new Date(iso).toLocaleDateString('en-CA') === todayStr
  ).length
  const capped = Math.min(doneToday, target)
  const pct = Math.min(100, Math.round((doneToday / target) * 100))
  const met = doneToday >= target

  // Ring geometry
  const R = 26
  const C = 2 * Math.PI * R
  const dash = (pct / 100) * C

  return (
    <div
      className="bg-white rounded-3xl p-5 flex items-center gap-4"
      style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
    >
      <div className="relative flex-shrink-0" style={{ width: 64, height: 64 }}>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r={R} fill="none" stroke="#F0F0F0" strokeWidth="7" />
          <motion.circle
            cx="32" cy="32" r={R}
            fill="none"
            stroke={met ? '#58CC02' : '#FF6B35'}
            strokeWidth="7"
            strokeLinecap="round"
            transform="rotate(-90 32 32)"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C - dash }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-lg">
          {met ? '✅' : '🎯'}
        </div>
      </div>

      <div className="flex-1">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-black" style={{ color: met ? '#58CC02' : '#FF6B35' }}>
            {capped}
          </span>
          <span className="text-sm font-extrabold text-[#AFAFAF]">/ {target} today</span>
        </div>
        <p className="text-xs text-[#777777] font-semibold mt-0.5">
          {met
            ? streak > 0
              ? `Daily goal hit — ${streak}-day streak secured! 🔥`
              : 'Daily goal complete! 🎉'
            : `${target - doneToday} more session${target - doneToday > 1 ? 's' : ''} to keep your streak`}
        </p>
      </div>
    </div>
  )
}
