'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  hints: string[]
  hintsUsed: number
  onUseHint: () => void
}

export default function HintPanel({ hints, hintsUsed, onUseHint }: Props) {
  const [open, setOpen] = useState(false)

  function handleUseHint() {
    onUseHint()
    setOpen(true)
  }

  return (
    <div
      className="bg-white rounded-2xl overflow-hidden"
      style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3"
      >
        <span className="flex items-center gap-2">
          <span className="text-[#49C0F8] text-lg">💡</span>
          <span className="font-extrabold text-[#3C3C3C] text-sm">
            Hints {hintsUsed > 0 ? `(${hintsUsed}/3 used)` : ''}
          </span>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          className="text-[#AFAFAF] text-xs"
        >
          ▼
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2 border-t border-[#F0F0F0] pt-3">
              {hints.slice(0, hintsUsed).map((hint, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="text-sm text-[#3C3C3C] bg-[#E8F7FF] rounded-xl px-3 py-2.5 leading-relaxed"
                >
                  <span className="font-extrabold text-[#49C0F8]">Hint {i + 1}: </span>
                  {hint}
                </motion.div>
              ))}

              {hintsUsed < 3 && (
                <button
                  onClick={handleUseHint}
                  className="w-full text-sm font-extrabold text-[#49C0F8] py-2.5 rounded-xl bg-[#E8F7FF] transition-all active:scale-97"
                >
                  {hintsUsed === 0 ? '💡 Use a hint' : `💡 Reveal hint ${hintsUsed + 1}`}
                  {hintsUsed === 2 && <span className="text-[#E8453C] ml-1">(caps XP at 5)</span>}
                </button>
              )}

              {hintsUsed >= 3 && (
                <p className="text-xs text-[#AFAFAF] font-bold text-center py-1">All hints revealed</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
