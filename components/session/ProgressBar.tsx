'use client'

import { motion } from 'framer-motion'

interface Props {
  current: number
  total: number
}

export default function ProgressBar({ current, total }: Props) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 relative pt-3 pb-1">
        {/* Track */}
        <div className="h-3 bg-[#F0F0F0] rounded-full overflow-visible relative">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #FF6B35, #FFB800)' }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
        {/* Archie riding the bar */}
        <motion.div
          className="absolute -top-0.5 text-base pointer-events-none"
          animate={{ left: `calc(${pct}% - 10px)` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          style={{ left: `calc(${pct}% - 10px)` }}
        >
          🦉
        </motion.div>
      </div>
      <span className="text-xs font-extrabold text-[#AFAFAF] tabular-nums flex-shrink-0">
        {current}/{total}
      </span>
    </div>
  )
}
