'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, MatchingContent, MatchingPair } from '@/lib/types'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 4 visually distinct colors for pairs
const PAIR_PALETTE = [
  { solid: '#E8453C', light: '#FFEEED', text: '#E8453C' },  // red
  { solid: '#3B82F6', light: '#EFF6FF', text: '#3B82F6' },  // blue
  { solid: '#8B5CF6', light: '#F5F3FF', text: '#8B5CF6' },  // purple
  { solid: '#14B8A6', light: '#F0FDFA', text: '#14B8A6' },  // teal
]

export default function Matching({ question, onDone }: Props) {
  const content = question.content as MatchingContent
  const [shuffledRight] = useState<MatchingPair[]>(() => shuffle(content.pairs))
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)
  const [pairs, setPairs] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState(false)

  const allPaired = Object.keys(pairs).length === content.pairs.length
  const rightToLeft = Object.fromEntries(Object.entries(pairs).map(([l, r]) => [r, l]))

  function getPairIndex(leftId: string): number {
    return content.pairs.findIndex(p => p.id === leftId)
  }

  function isCorrectPair(leftId: string): boolean {
    const matchedRightId = pairs[leftId]
    if (!matchedRightId) return false
    const left = content.pairs.find(p => p.id === leftId)
    const right = content.pairs.find(p => p.id === matchedRightId)
    return left?.right === right?.right
  }

  const allCorrect = checked && content.pairs.every(p => isCorrectPair(p.id))

  function handleLeftTap(pairId: string) {
    if (checked) return
    setSelectedLeft(pairId === selectedLeft ? null : pairId)
  }

  function handleRightTap(pair: MatchingPair) {
    if (checked || !selectedLeft) return
    const newPairs = { ...pairs }
    const prevLeft = rightToLeft[pair.id]
    if (prevLeft) delete newPairs[prevLeft]
    if (newPairs[selectedLeft]) delete newPairs[selectedLeft]
    newPairs[selectedLeft] = pair.id
    setPairs(newPairs)
    setSelectedLeft(null)
  }

  function leftStyle(pairId: string) {
    if (checked) {
      return isCorrectPair(pairId)
        ? { bg: '#F0FAE8', border: '#58CC02', text: '#58CC02' }
        : { bg: '#FFEEED', border: '#E8453C', text: '#E8453C' }
    }
    if (selectedLeft === pairId) return { bg: '#F5F5F5', border: '#3C3C3C', text: '#3C3C3C' }
    if (pairs[pairId]) {
      const c = PAIR_PALETTE[getPairIndex(pairId) % PAIR_PALETTE.length]
      return { bg: c.light, border: c.solid, text: c.text }
    }
    return { bg: '#FFFFFF', border: '#F0F0F0', text: '#3C3C3C' }
  }

  function rightStyle(pair: MatchingPair) {
    const leftId = rightToLeft[pair.id]
    if (checked && leftId) {
      return isCorrectPair(leftId)
        ? { bg: '#F0FAE8', border: '#58CC02', text: '#58CC02' }
        : { bg: '#FFEEED', border: '#E8453C', text: '#E8453C' }
    }
    if (leftId) {
      const c = PAIR_PALETTE[getPairIndex(leftId) % PAIR_PALETTE.length]
      return { bg: c.light, border: c.solid, text: c.text }
    }
    return { bg: '#FFFFFF', border: '#F0F0F0', text: '#777777' }
  }

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario */}
      <div
        className="bg-white rounded-3xl p-5 border-l-4 border-[#58CC02]"
        style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}
      >
        <p className="text-xs font-extrabold text-[#58CC02] uppercase tracking-wider mb-2">Match the pairs</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
      </div>

      {/* Matching grid */}
      <div className="grid grid-cols-2 gap-2">
        {/* Left column */}
        <div className="space-y-2">
          {content.pairs.map(pair => {
            const s = leftStyle(pair.id)
            const isSelected = selectedLeft === pair.id
            return (
              <motion.button
                key={pair.id}
                whileTap={{ scale: 0.96 }}
                animate={{ scale: isSelected ? 1.02 : 1 }}
                onClick={() => handleLeftTap(pair.id)}
                className="w-full text-left border-2 rounded-2xl px-3 py-3 text-sm font-extrabold transition-colors"
                style={{ backgroundColor: s.bg, borderColor: s.border, color: s.text, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
              >
                {pair.left}
              </motion.button>
            )
          })}
        </div>

        {/* Right column */}
        <div className="space-y-2">
          {shuffledRight.map(pair => {
            const s = rightStyle(pair)
            const isPaired = !!rightToLeft[pair.id]
            return (
              <motion.button
                key={pair.id}
                whileTap={{ scale: 0.96 }}
                animate={selectedLeft && !isPaired ? { scale: [1, 1.02, 1] } : { scale: 1 }}
                transition={{ duration: 0.3 }}
                onClick={() => handleRightTap(pair)}
                className="w-full text-left border-2 rounded-2xl px-3 py-3 text-sm font-semibold transition-colors"
                style={{ backgroundColor: s.bg, borderColor: s.border, color: s.text, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
              >
                {pair.right}
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Interaction hint */}
      {!checked && !selectedLeft && Object.keys(pairs).length === 0 && (
        <p className="text-xs text-center text-[#AFAFAF] font-bold">
          Tap left → then tap right to match
        </p>
      )}
      {!checked && selectedLeft && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-center font-extrabold text-[#FF6B35]"
        >
          Now tap a right-side item to pair ✨
        </motion.p>
      )}

      {/* Check button */}
      {!checked && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setChecked(true)}
          disabled={!allPaired}
          className="w-full text-white font-extrabold py-4 rounded-2xl transition-all disabled:opacity-40"
          style={allPaired ? {
            background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
            boxShadow: '0 4px 16px rgba(255,107,53,0.3)',
          } : { backgroundColor: '#F0F0F0', color: '#AFAFAF' }}
        >
          {allPaired ? 'Check Pairs ✓' : `Match all ${content.pairs.length} pairs to continue`}
        </motion.button>
      )}

      {/* Result */}
      <AnimatePresence>
        {checked && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="space-y-3"
          >
            <div
              className="rounded-2xl px-4 py-3 flex items-center gap-3"
              style={{
                backgroundColor: allCorrect ? '#F0FAE8' : '#FFF8E6',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
              }}
            >
              <span className="text-2xl">🦉</span>
              <p className="font-extrabold text-sm" style={{ color: allCorrect ? '#58CC02' : '#FFB800' }}>
                {allCorrect ? 'Perfect match! +75 XP ⭐' : 'Some wrong — +40 XP · Review and learn!'}
              </p>
            </div>

            {/* Correct pairings */}
            {!allCorrect && (
              <div
                className="bg-white rounded-2xl p-4"
                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
              >
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-3">Correct pairings</p>
                <div className="space-y-2">
                  {content.pairs.map(pair => (
                    <div key={pair.id} className="flex items-start gap-2 text-sm">
                      <span className="font-extrabold text-[#3C3C3C] flex-shrink-0 min-w-[40%]">{pair.left}</span>
                      <span className="text-[#AFAFAF] flex-shrink-0">→</span>
                      <span className="text-[#777777] font-semibold leading-snug">{pair.right}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Explanation */}
            {content.explanation && (
              <div
                className="bg-white rounded-2xl p-4"
                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
              >
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Why?</p>
                <p className="text-sm text-[#3C3C3C] leading-relaxed font-semibold">{content.explanation}</p>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onDone(allCorrect)}
              className="w-full text-white font-extrabold py-4 rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
                boxShadow: '0 4px 16px rgba(255,107,53,0.3)',
              }}
            >
              Continue →
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
