'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, MCQContent } from '@/lib/types'
import { haptic } from '@/lib/haptics'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

export default function MCQ({ question, onDone }: Props) {
  const content = question.content as MCQContent
  const [selected, setSelected] = useState<string | null>(null)
  const isCorrect = selected === content.correctId

  function handlePick(id: string) {
    if (selected) return
    haptic(id === content.correctId ? 'correct' : 'wrong')
    setSelected(id)
  }

  function getCardStyle(id: string) {
    if (!selected) return { bg: '#FFFFFF', border: 'transparent' }
    if (id === content.correctId) return { bg: '#F0FAE8', border: '#58CC02' }
    if (id === selected) return { bg: '#FFEEED', border: '#E8453C' }
    return { bg: '#FAFAFA', border: 'transparent' }
  }

  function getOpacity(id: string) {
    if (!selected) return 1
    if (id === content.correctId || id === selected) return 1
    return 0.45
  }

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario */}
      <div
        className="bg-white rounded-3xl p-5 border-l-4 border-[#9B59B6]"
        style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}
      >
        <p className="text-xs font-extrabold text-[#9B59B6] uppercase tracking-wider mb-2">Question</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
      </div>

      {/* Options */}
      <div className="flex flex-col gap-2.5">
        {content.options.map((opt) => {
          const style = getCardStyle(opt.id)
          const isThisCorrect = opt.id === content.correctId
          const isThisSelected = opt.id === selected

          return (
            <motion.button
              key={opt.id}
              onClick={() => handlePick(opt.id)}
              animate={{
                opacity: getOpacity(opt.id),
                ...(selected && isThisSelected && !isThisCorrect
                  ? { x: [0, -6, 6, -6, 6, 0] }
                  : { x: 0 }),
                ...(selected && isThisCorrect
                  ? { y: [0, -4, 0] }
                  : { y: 0 }),
              }}
              transition={
                selected && isThisSelected && !isThisCorrect
                  ? { duration: 0.4, ease: 'easeInOut' }
                  : selected && isThisCorrect
                  ? { duration: 0.45, ease: 'easeOut' }
                  : { type: 'spring', stiffness: 300, damping: 20 }
              }
              whileHover={!selected ? { scale: 1.01, y: -1 } : {}}
              whileTap={!selected ? { scale: 0.98 } : {}}
              className="flex items-center gap-3 p-4 text-left rounded-2xl border-2 transition-colors"
              style={{
                backgroundColor: style.bg,
                borderColor: style.border,
                boxShadow: selected
                  ? isThisCorrect
                    ? '0 4px 16px rgba(88,204,2,0.2)'
                    : isThisSelected
                    ? '0 4px 16px rgba(232,69,60,0.15)'
                    : 'none'
                  : '0 2px 12px rgba(0,0,0,0.05)',
              }}
            >
              {/* Option label */}
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-black flex-shrink-0"
                style={{
                  backgroundColor: selected
                    ? isThisCorrect ? '#58CC02' : isThisSelected ? '#E8453C' : '#F0F0F0'
                    : '#F0F0F0',
                  color: selected && (isThisCorrect || isThisSelected) ? '#FFFFFF' : '#777777',
                }}
              >
                {selected && isThisCorrect ? '✓' : selected && isThisSelected ? '✗' : opt.id.toUpperCase()}
              </span>

              <span className="font-semibold text-sm text-[#3C3C3C] leading-snug flex-1">{opt.text}</span>
            </motion.button>
          )
        })}
      </div>

      {/* Result */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="space-y-3"
          >
            {/* Archie feedback */}
            <div
              className="rounded-2xl px-4 py-3 flex items-center gap-3"
              style={{
                backgroundColor: isCorrect ? '#F0FAE8' : '#FFEEED',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
              }}
            >
              <span className="text-2xl">🦉</span>
              <div>
                <p className="font-extrabold text-sm" style={{ color: isCorrect ? '#58CC02' : '#E8453C' }}>
                  {isCorrect ? 'Correct! +50 XP ⭐' : 'Almost! +10 XP'}
                </p>
                <p className="text-xs font-semibold" style={{ color: isCorrect ? '#58CC02' : '#E8453C', opacity: 0.8 }}>
                  {isCorrect ? 'Nice reasoning!' : 'Keep going, you\'ve got this!'}
                </p>
              </div>
            </div>

            {/* Explanation */}
            <div
              className="bg-white rounded-2xl p-4"
              style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
            >
              <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Why?</p>
              <p className="text-sm text-[#3C3C3C] leading-relaxed font-semibold">{content.explanation}</p>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onDone(isCorrect)}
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
