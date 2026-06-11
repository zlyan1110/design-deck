'use client'

import { motion } from 'framer-motion'
import { GraphNode, GraphEdge } from '@/lib/types'

export type NodeVisual = 'default' | 'selected' | 'correct' | 'wrong' | 'missed' | 'failed' | 'affected' | 'dim'

const NODE_STYLES: Record<NodeVisual, { bg: string; border: string; text: string; dashed?: boolean }> = {
  default:  { bg: '#FFFFFF', border: '#E0E0E0', text: '#3C3C3C' },
  selected: { bg: '#FFF3EE', border: '#FF6B35', text: '#FF6B35' },
  correct:  { bg: '#F0FAE8', border: '#58CC02', text: '#3C7A00' },
  wrong:    { bg: '#FFEEED', border: '#E8453C', text: '#E8453C' },
  missed:   { bg: '#FFFFFF', border: '#58CC02', text: '#3C7A00', dashed: true },
  failed:   { bg: '#FFEEED', border: '#E8453C', text: '#E8453C' },
  affected: { bg: '#FFF8E6', border: '#FFB800', text: '#9A6B00' },
  dim:      { bg: '#FAFAFA', border: '#F0F0F0', text: '#C8C8C8' },
}

export interface EdgeRender extends GraphEdge {
  color?: string
  dashed?: boolean
}

const MARKER_COLORS = ['#9AA0A6', '#58CC02', '#E8453C', '#FFB800']
const markerId = (color: string) => `arrow-${color.replace('#', '')}`

interface Props {
  nodes: GraphNode[]
  edges?: EdgeRender[]
  nodeVisual?: (id: string) => NodeVisual
  nodeBadge?: (id: string) => string | null
  onNodeTap?: (id: string) => void
  height?: number
}

export default function NodeGraph({ nodes, edges = [], nodeVisual, nodeBadge, onNodeTap, height = 320 }: Props) {
  const posById = Object.fromEntries(nodes.map(n => [n.id, n]))

  return (
    <div className="relative w-full" style={{ height }}>
      {/* Edges (behind nodes) */}
      <svg className="absolute inset-0 w-full h-full" style={{ overflow: 'visible' }}>
        <defs>
          {MARKER_COLORS.map(c => (
            <marker
              key={c}
              id={markerId(c)}
              markerWidth="9"
              markerHeight="9"
              refX="7"
              refY="3"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0,0 L7,3 L0,6 Z" fill={c} />
            </marker>
          ))}
        </defs>
        {edges.map((e, i) => {
          const a = posById[e.from]
          const b = posById[e.to]
          if (!a || !b) return null
          const color = e.color ?? '#9AA0A6'
          const marker = MARKER_COLORS.includes(color) ? color : '#9AA0A6'
          return (
            <motion.line
              key={`${e.from}-${e.to}-${i}`}
              x1={`${a.x}%`} y1={`${a.y}%`}
              x2={`${b.x}%`} y2={`${b.y}%`}
              stroke={color}
              strokeWidth={2.5}
              strokeDasharray={e.dashed ? '5 4' : undefined}
              markerEnd={`url(#${markerId(marker)})`}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
            />
          )
        })}
      </svg>

      {/* Nodes */}
      {nodes.map(n => {
        const v = nodeVisual?.(n.id) ?? 'default'
        const s = NODE_STYLES[v]
        const badge = nodeBadge?.(n.id)
        return (
          <motion.button
            key={n.id}
            type="button"
            disabled={!onNodeTap}
            onClick={() => onNodeTap?.(n.id)}
            whileTap={onNodeTap ? { scale: 0.93 } : undefined}
            animate={{ scale: v === 'selected' ? 1.06 : 1 }}
            className="absolute flex flex-col items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center"
            style={{
              left: `${n.x}%`,
              top: `${n.y}%`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: s.bg,
              borderColor: s.border,
              borderStyle: s.dashed ? 'dashed' : 'solid',
              color: s.text,
              minWidth: 64,
              maxWidth: 110,
              boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
              zIndex: 2,
            }}
          >
            {n.icon && <span className="text-xl leading-none mb-0.5">{n.icon}</span>}
            <span className="text-[11px] font-extrabold leading-tight">{n.label}</span>
            {badge && (
              <span className="absolute -top-2 -right-2 text-sm bg-white rounded-full leading-none">{badge}</span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}
