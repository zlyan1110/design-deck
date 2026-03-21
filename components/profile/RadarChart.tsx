'use client'

import { motion } from 'framer-motion'

const DOMAINS = [
  { key: 'caching',     label: 'Caching' },
  { key: 'databases',   label: 'Databases' },
  { key: 'networking',  label: 'Networking' },
  { key: 'messaging',   label: 'Messaging' },
  { key: 'scalability', label: 'Scalability' },
  { key: 'classics',    label: 'Classics' },
  { key: 'distributed', label: 'Distributed' },
  { key: 'cloud',       label: 'Cloud' },
]

const SIZE = 300
const CENTER = SIZE / 2
const RADIUS = 90

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg - 90) * (Math.PI / 180)
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) }
}

function polygon(scores: number[]) {
  return scores
    .map((s, i) => {
      const { x, y } = polar((360 / scores.length) * i, (s / 100) * RADIUS)
      return `${x},${y}`
    })
    .join(' ')
}

interface Props {
  scores: Record<string, number>
}

export default function RadarChart({ scores }: Props) {
  const values = DOMAINS.map(d => scores[d.key] ?? 0)
  const hasData = values.some(v => v > 0)
  const n = DOMAINS.length

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} overflow="visible" style={{ display: 'block', margin: '0 auto' }}>
      {/* Background rings */}
      {[25, 50, 75, 100].map(ring => (
        <polygon
          key={ring}
          points={DOMAINS.map((_, i) => {
            const { x, y } = polar((360 / n) * i, (ring / 100) * RADIUS)
            return `${x},${y}`
          }).join(' ')}
          fill="none"
          stroke="#F0F0F0"
          strokeWidth="1.5"
        />
      ))}

      {/* Axis lines */}
      {DOMAINS.map((_, i) => {
        const { x, y } = polar((360 / n) * i, RADIUS)
        return <line key={i} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="#F0F0F0" strokeWidth="1.5" />
      })}

      {/* Score polygon */}
      {hasData && (
        <motion.polygon
          points={polygon(values)}
          fill="rgba(255,107,53,0.12)"
          stroke="#FF6B35"
          strokeWidth="2.5"
          strokeLinejoin="round"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}
        />
      )}

      {/* Empty state */}
      {!hasData && (
        <polygon
          points={DOMAINS.map((_, i) => {
            const { x, y } = polar((360 / n) * i, 6)
            return `${x},${y}`
          }).join(' ')}
          fill="rgba(240,240,240,0.6)"
          stroke="#F0F0F0"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      )}

      {/* Dots */}
      {hasData && values.map((score, i) => {
        const { x, y } = polar((360 / n) * i, (score / 100) * RADIUS)
        return <circle key={i} cx={x} cy={y} r="4" fill="#FF6B35" />
      })}

      {/* Labels */}
      {DOMAINS.map((d, i) => {
        const { x, y } = polar((360 / n) * i, RADIUS + 22)
        const anchor = x < CENTER - 4 ? 'end' : x > CENTER + 4 ? 'start' : 'middle'
        return (
          <text
            key={d.key}
            x={x}
            y={y + 4}
            textAnchor={anchor}
            fontSize="9"
            fontWeight="800"
            fill="#AFAFAF"
          >
            {d.label}
          </text>
        )
      })}
    </svg>
  )
}
