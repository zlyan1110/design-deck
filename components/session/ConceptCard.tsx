'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, ConceptContent } from '@/lib/types'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

export default function ConceptCard({ question, onDone }: Props) {
  const content = question.content as ConceptContent
  const [choice, setChoice] = useState<'got_it' | 'not_sure' | null>(null)

  function handleChoice(c: 'got_it' | 'not_sure') {
    setChoice(c)
  }

  return (
    <div className="flex-1 flex flex-col gap-4 py-2" style={{ perspective: '1000px' }}>
      <AnimatePresence mode="wait">
        {!choice ? (
          /* Front */
          <motion.div
            key="front"
            initial={{ opacity: 0, rotateY: -15 }}
            animate={{ opacity: 1, rotateY: 0 }}
            exit={{ opacity: 0, rotateY: 15, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col"
          >
            <div
              className="flex-1 bg-white rounded-3xl p-6 flex flex-col gap-4 border-l-4 border-[#49C0F8]"
              style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[#49C0F8] bg-[#E8F7FF] px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Concept
                </span>
              </div>

              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="text-6xl text-center py-2"
              >
                {content.front.emoji}
              </motion.div>

              <p className="text-[#3C3C3C] text-base leading-relaxed font-semibold">
                {content.front.scenario}
              </p>
              <p className="text-sm text-[#49C0F8] font-bold italic">{content.front.hint}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => handleChoice('not_sure')}
                className="py-4 rounded-2xl font-extrabold text-[#777777] bg-white"
                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}
              >
                🤔 Not sure
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => handleChoice('got_it')}
                className="py-4 rounded-2xl font-extrabold text-white"
                style={{
                  background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
                  boxShadow: '0 4px 16px rgba(255,107,53,0.3)',
                }}
              >
                ✓ Got it!
              </motion.button>
            </div>
          </motion.div>
        ) : (
          /* Back */
          <motion.div
            key="back"
            initial={{ opacity: 0, rotateY: -15, scale: 0.95 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col"
          >
            <div
              className="flex-1 bg-white rounded-3xl p-6 flex flex-col gap-4 border-l-4 border-[#58CC02]"
              style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-[#49C0F8] bg-[#E8F7FF] px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Concept
                </span>
                {choice === 'got_it' && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="text-xs font-extrabold text-[#58CC02] bg-[#F0FAE8] px-2.5 py-1 rounded-full"
                  >
                    +30 XP ⭐
                  </motion.span>
                )}
                {/* Archie feedback */}
                <span className="text-xs font-bold text-[#777777] ml-auto">
                  {choice === 'got_it' ? '🦉 Nailed it!' : '🦉 Now you know!'}
                </span>
              </div>

              <h3 className="text-2xl font-black text-[#3C3C3C]">{content.back.term}</h3>
              <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.back.definition}</p>

              <div className="bg-[#FFF8E6] rounded-2xl p-4">
                <p className="text-xs font-extrabold text-[#FFB800] uppercase tracking-wider mb-1">Real example</p>
                <p className="text-sm text-[#3C3C3C] font-semibold leading-relaxed">{content.back.example}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {content.back.tags.map(tag => (
                  <span key={tag} className="text-xs bg-[#F0F0F0] text-[#777777] font-bold px-3 py-1 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onDone(true)}
              className="mt-4 w-full text-white font-black text-base py-4 rounded-2xl"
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
