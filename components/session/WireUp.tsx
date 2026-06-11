'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, WireupContent, GraphEdge } from '@/lib/types'
import { haptic } from '@/lib/haptics'
import NodeGraph, { EdgeRender, NodeVisual } from './graph/NodeGraph'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

const key = (e: GraphEdge) => `${e.from}->${e.to}`

export default function WireUp({ question, onDone }: Props) {
  const content = question.content as WireupContent
  const [selected, setSelected] = useState<string | null>(null)
  const [userEdges, setUserEdges] = useState<GraphEdge[]>([])
  const [checked, setChecked] = useState(false)

  const correctSet = new Set(content.edges.map(key))
  const userSet = new Set(userEdges.map(key))
  const isCorrect =
    userSet.size === correctSet.size && [...userSet].every(k => correctSet.has(k))

  function handleNodeTap(id: string) {
    if (checked) return
    haptic('tap')
    if (selected === null) {
      setSelected(id)
      return
    }
    if (selected === id) {
      setSelected(null)
      return
    }
    const edge = { from: selected, to: id }
    const exists = userEdges.some(e => key(e) === key(edge))
    setUserEdges(prev => (exists ? prev.filter(e => key(e) !== key(edge)) : [...prev, edge]))
    setSelected(null)
  }

  function handleCheck() {
    haptic(isCorrect ? 'correct' : 'wrong')
    setChecked(true)
    setSelected(null)
  }

  // Edges to render
  let renderEdges: EdgeRender[]
  if (!checked) {
    renderEdges = userEdges.map(e => ({ ...e, color: '#9AA0A6' }))
  } else {
    renderEdges = [
      ...userEdges.map(e => ({ ...e, color: correctSet.has(key(e)) ? '#58CC02' : '#E8453C' })),
      ...content.edges
        .filter(e => !userSet.has(key(e)))
        .map(e => ({ ...e, color: '#FFB800', dashed: true })),
    ]
  }

  const nodeVisual = (id: string): NodeVisual => (!checked && selected === id ? 'selected' : 'default')

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario */}
      <div className="bg-white rounded-3xl p-5 border-l-4 border-[#14B8A6]" style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}>
        <p className="text-xs font-extrabold text-[#14B8A6] uppercase tracking-wider mb-2">Wire up the architecture</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
      </div>

      {/* Canvas */}
      <div className="bg-white rounded-3xl p-3" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
        <NodeGraph
          nodes={content.nodes}
          edges={renderEdges}
          nodeVisual={nodeVisual}
          onNodeTap={checked ? undefined : handleNodeTap}
          height={320}
        />
      </div>

      {!checked && (
        <p className="text-xs text-center font-bold text-[#AFAFAF]">
          {selected
            ? 'Now tap the component it connects TO ✨'
            : 'Tap a component, then tap another to draw a connection (source → target)'}
        </p>
      )}

      {/* Controls */}
      {!checked ? (
        <div className="flex gap-2">
          <button
            onClick={() => { setUserEdges(prev => prev.slice(0, -1)); setSelected(null) }}
            disabled={userEdges.length === 0}
            className="flex-1 py-3 rounded-2xl font-extrabold text-[#777777] bg-white disabled:opacity-40"
            style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
          >
            ↩︎ Undo
          </button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleCheck}
            disabled={userEdges.length === 0}
            className="flex-[2] py-3.5 rounded-2xl font-extrabold text-white disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)', boxShadow: '0 4px 16px rgba(255,107,53,0.3)' }}
          >
            Check Wiring ✓
          </motion.button>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="space-y-3"
          >
            <div
              className="rounded-2xl px-4 py-3 flex items-center gap-3"
              style={{ backgroundColor: isCorrect ? '#F0FAE8' : '#FFEEED', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
            >
              <span className="text-2xl">🦉</span>
              <p className="font-extrabold text-sm" style={{ color: isCorrect ? '#58CC02' : '#E8453C' }}>
                {isCorrect ? 'Wired correctly! +75 XP ⭐' : 'Not quite — +15 XP · green = right, red = wrong, dashed = missed'}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4" style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
              <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Why?</p>
              <p className="text-sm text-[#3C3C3C] leading-relaxed font-semibold">{content.explanation}</p>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onDone(isCorrect)}
              className="w-full text-white font-extrabold py-4 rounded-2xl"
              style={{ background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)', boxShadow: '0 4px 16px rgba(255,107,53,0.3)' }}
            >
              Continue →
            </motion.button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
