'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, DuelContent } from '@/lib/types'
import { haptic } from '@/lib/haptics'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

type Choice = 'A' | 'B' | null

export default function BinaryDuel({ question, onDone }: Props) {
  const content = question.content as DuelContent
  const [chosen, setChosen] = useState<Choice>(null)
  const isCorrect = chosen === content.correct

  function handlePick(choice: 'A' | 'B') {
    if (chosen) return
    haptic(choice === content.correct ? 'correct' : 'wrong')
    setChosen(choice)
  }

  function getCardStyle(opt: 'A' | 'B') {
    if (!chosen) return { background: '#FFFFFF', borderColor: 'transparent', scale: 1 }
    const isThisCorrect = opt === content.correct
    const isThisChosen  = opt === chosen
    if (isThisCorrect)  return { background: '#F0FAE8', borderColor: '#58CC02', scale: 1.02 }
    if (isThisChosen)   return { background: '#FFEEED', borderColor: '#E8453C', scale: 0.97 }
    return { background: '#FAFAFA', borderColor: 'transparent', scale: 0.95 }
  }

  function getOpacity(opt: 'A' | 'B') {
    if (!chosen) return 1
    if (opt === content.correct || opt === chosen) return 1
    return 0.45
  }

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario card */}
      <div
        className="bg-white rounded-3xl p-5 border-l-4 border-[#FF6B35]"
        style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}
      >
        <p className="text-xs font-extrabold text-[#FF6B35] uppercase tracking-wider mb-2">Scenario</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
      </div>

      {/* Options */}
      <div className="grid grid-cols-2 gap-3">
        {(['A', 'B'] as const).map(opt => {
          const option = opt === 'A' ? content.optionA : content.optionB
          const style = getCardStyle(opt)
          const isThisChosen = chosen === opt
          const isThisCorrect = opt === content.correct

          return (
            <motion.button
              key={opt}
              onClick={() => handlePick(opt)}
              animate={{
                scale: style.scale,
                opacity: getOpacity(opt),
                ...(chosen && isThisChosen && !isThisCorrect
                  ? { x: [0, -8, 8, -8, 8, 0] }
                  : { x: 0 }),
                ...(chosen && isThisCorrect
                  ? { y: [0, -6, 0] }
                  : { y: 0 }),
              }}
              transition={
                chosen && isThisChosen && !isThisCorrect
                  ? { duration: 0.4, ease: 'easeInOut' }
                  : chosen && isThisCorrect
                  ? { duration: 0.45, ease: 'easeOut' }
                  : { type: 'spring', stiffness: 300, damping: 20 }
              }
              whileHover={!chosen ? { scale: 1.03, y: -2 } : {}}
              whileTap={!chosen ? { scale: 0.97 } : {}}
              className="flex flex-col p-4 text-left rounded-3xl border-2 transition-colors min-h-[140px]"
              style={{
                backgroundColor: style.background,
                borderColor: style.borderColor,
                boxShadow: chosen
                  ? opt === content.correct
                    ? '0 4px 20px rgba(88,204,2,0.2)'
                    : opt === chosen
                    ? '0 4px 20px rgba(232,69,60,0.15)'
                    : 'none'
                  : '0 2px 16px rgba(0,0,0,0.07)',
              }}
            >
              <span className="text-4xl mb-3">{option.icon}</span>
              <span className="font-extrabold text-[#3C3C3C] text-sm leading-tight">{option.name}</span>
              <span className="text-xs text-[#777777] font-semibold mt-1 leading-relaxed">{option.desc}</span>

              {chosen && (
                <span className="mt-2 text-lg">
                  {opt === content.correct ? '✅' : opt === chosen ? '❌' : ''}
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Result */}
      <AnimatePresence>
        {chosen && (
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
                  {isCorrect ? 'Great instinct!' : 'Keep going, you\'ve got this!'}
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
