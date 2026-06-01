'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  AnswerRecord, Question,
  ConceptContent, DuelContent, MCQContent, OrderingContent, MatchingContent,
  WireupContent, FailureContent,
} from '@/lib/types'

interface Props {
  answers: AnswerRecord[]
  questions: Question[]
  totalXp: number
  bonusXp: number
  total: number
}

function clip(s: string, n = 72): string {
  return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s
}

/** Title + takeaway for a missed-question recap row. */
function recapOf(q: Question): { title: string; body: string } {
  switch (q.question_type) {
    case 'concept': {
      const c = q.content as ConceptContent
      return { title: c.back.term, body: c.back.definition }
    }
    case 'duel': {
      const c = q.content as DuelContent
      const correct = c.correct === 'A' ? c.optionA.name : c.optionB.name
      return { title: `✅ ${correct}`, body: c.explanation }
    }
    case 'mcq': {
      const c = q.content as MCQContent
      return { title: clip(c.scenario), body: c.explanation }
    }
    case 'ordering': {
      const c = q.content as OrderingContent
      return { title: clip(c.scenario), body: c.explanation }
    }
    case 'matching': {
      const c = q.content as MatchingContent
      return { title: clip(c.scenario), body: c.explanation }
    }
    case 'wireup': {
      const c = q.content as WireupContent
      return { title: clip(c.scenario), body: c.explanation }
    }
    case 'failure': {
      const c = q.content as FailureContent
      return { title: clip(c.scenario), body: c.explanation }
    }
    default:
      return { title: '', body: '' }
  }
}

const CONFETTI_COLORS = ['#FF6B35', '#FFB800', '#58CC02', '#49C0F8', '#E8453C', '#9B59B6']

function Confetti({ count = 20 }: { count?: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      x: 10 + Math.random() * 80,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: Math.random() * 0.6,
      size: 6 + Math.random() * 6,
      rotate: Math.random() * 360,
    }))
  )

  return (
    <div className="absolute inset-x-0 top-0 h-48 overflow-hidden pointer-events-none">
      {pieces.map(p => (
        <motion.div
          key={p.id}
          initial={{ y: -10, x: `${p.x}%`, opacity: 1, rotate: p.rotate }}
          animate={{ y: 200, opacity: 0, rotate: p.rotate + 180 }}
          transition={{ duration: 1.8, delay: p.delay, ease: 'easeIn' }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  )
}

export default function SessionComplete({ answers, questions, totalXp, bonusXp, total }: Props) {
  const router = useRouter()
  const correct = answers.filter(a => a.isCorrect).length
  const accuracy = Math.round((correct / total) * 100)
  const grandTotal = totalXp + bonusXp
  const isPerfect = total > 0 && correct === total
  const missed = questions.filter((_, i) => answers[i] && !answers[i].isCorrect)
  const [showBreakdown, setShowBreakdown] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setShowBreakdown(true), 600)
    return () => clearTimeout(t)
  }, [])

  const statsConfig = [
    { emoji: '⭐', value: `+${grandTotal}`, label: 'XP Earned', bg: '#FFF8E6', color: '#FFB800' },
    { emoji: '🎯', value: `${accuracy}%`,   label: 'Accuracy',  bg: '#F0FAE8', color: '#58CC02' },
    { emoji: '✅', value: `${correct}/${total}`, label: 'Correct', bg: '#E8F7FF', color: '#49C0F8' },
    { emoji: '🎁', value: `+${bonusXp}`,    label: 'Bonus XP',  bg: '#FFF3EE', color: '#FF6B35' },
  ]

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <Confetti count={isPerfect ? 70 : 20} />

      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="w-full max-w-[560px]"
      >
        {/* Archie celebration */}
        <div className="text-center mb-6">
          <motion.div
            animate={isPerfect ? { y: [0, -14, 0], rotate: [0, -8, 8, 0] } : { y: [0, -10, 0] }}
            transition={{ repeat: isPerfect ? 4 : 3, duration: 0.5, ease: 'easeInOut' }}
            className="text-7xl inline-block"
          >
            {isPerfect ? '🏆' : '🦉'}
          </motion.div>
          {isPerfect && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', delay: 0.15, stiffness: 400, damping: 14 }}
              className="mx-auto mt-3 inline-block px-4 py-1.5 rounded-full text-sm font-black text-white tracking-widest"
              style={{ background: 'linear-gradient(135deg, #FFB800, #FF6B35)', boxShadow: '0 4px 16px rgba(255,184,0,0.4)' }}
            >
              ⭐ PERFECT RUN {correct}/{total}
            </motion.div>
          )}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-2"
          >
            <h2 className="text-3xl font-black text-[#3C3C3C]">
              {isPerfect ? 'Flawless Session!' : 'Session Complete!'}
            </h2>
            <p className="text-[#777777] font-bold mt-1">
              {isPerfect
                ? `Every single one — all ${total} correct! 🔥`
                : accuracy >= 80 ? 'Incredible work! 🔥' : accuracy >= 60 ? 'Great job! Keep it up!' : 'Nice effort! Practice makes perfect.'}
            </p>
          </motion.div>
        </div>

        {/* XP badge */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', delay: 0.2, stiffness: 400, damping: 20 }}
          className="text-center mb-6"
        >
          <div
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full"
            style={{ background: 'linear-gradient(135deg, #FF6B35, #FFB800)', boxShadow: '0 6px 24px rgba(255,107,53,0.35)' }}
          >
            <span className="text-2xl">⭐</span>
            <span className="text-2xl font-black text-white">+{grandTotal} XP</span>
          </div>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {statsConfig.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.07 }}
              className="rounded-3xl p-4 text-center"
              style={{ backgroundColor: s.bg, boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
            >
              <div className="text-2xl mb-1">{s.emoji}</div>
              <div className="text-xl font-black" style={{ color: s.color }}>{s.value}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: s.color, opacity: 0.7 }}>
                {s.label}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Per-question breakdown */}
        {showBreakdown && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-4 mb-5 space-y-2"
            style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
          >
            <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Question breakdown</p>
            {answers.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#AFAFAF] w-5">Q{i + 1}</span>
                <span className="text-base">{a.isCorrect ? '✅' : '❌'}</span>
                <div className="flex-1 h-1.5 bg-[#F0F0F0] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (a.xpEarned / 75) * 100)}%`,
                      backgroundColor: a.isCorrect ? '#58CC02' : '#E8453C',
                    }}
                  />
                </div>
                <span className="text-xs font-extrabold text-[#FFB800] w-14 text-right">+{a.xpEarned} XP</span>
              </div>
            ))}
          </motion.div>
        )}

        {/* Review your mistakes */}
        {showBreakdown && missed.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white rounded-3xl p-4 mb-5 space-y-3"
            style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}
          >
            <p className="text-xs font-extrabold text-[#E8453C] uppercase tracking-widest">
              📌 Review your {missed.length === 1 ? 'miss' : `${missed.length} misses`}
            </p>
            {missed.map((q, i) => {
              const { title, body } = recapOf(q)
              return (
                <div key={i} className="border-l-2 border-[#FFD9D5] pl-3">
                  <p className="text-sm font-extrabold text-[#3C3C3C] leading-snug">{title}</p>
                  <p className="text-xs text-[#777777] font-semibold leading-relaxed mt-0.5">{body}</p>
                </div>
              )
            })}
          </motion.div>
        )}

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => router.push('/home')}
          className="w-full text-white font-black text-lg py-5 rounded-3xl"
          style={{
            background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
            boxShadow: '0 6px 24px rgba(255,107,53,0.35)',
          }}
        >
          Back to Home 🏠
        </motion.button>
      </motion.div>
    </div>
  )
}
