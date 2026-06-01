'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, FailureContent } from '@/lib/types'
import { haptic } from '@/lib/haptics'
import NodeGraph, { EdgeRender, NodeVisual } from './graph/NodeGraph'

interface Props {
  question: Question
  onDone: (isCorrect: boolean) => void
}

export default function FailureInjection({ question, onDone }: Props) {
  const content = question.content as FailureContent
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState(false)

  const affected = new Set(content.affectedNodeIds)
  const failedNode = content.nodes.find(n => n.id === content.failedNodeId)
  const isCorrect =
    selected.size === affected.size && [...selected].every(id => affected.has(id))

  function handleNodeTap(id: string) {
    if (checked || id === content.failedNodeId) return
    haptic('tap')
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleCheck() {
    haptic(isCorrect ? 'correct' : 'wrong')
    setChecked(true)
  }

  const nodeVisual = (id: string): NodeVisual => {
    if (id === content.failedNodeId) return 'failed'
    if (!checked) return selected.has(id) ? 'selected' : 'default'
    const isAffected = affected.has(id)
    const picked = selected.has(id)
    if (isAffected && picked) return 'correct'
    if (isAffected && !picked) return 'missed'
    if (!isAffected && picked) return 'wrong'
    return 'dim'
  }

  const nodeBadge = (id: string): string | null => {
    if (id === content.failedNodeId) return '💀'
    if (!checked) return null
    const isAffected = affected.has(id)
    const picked = selected.has(id)
    if (isAffected && picked) return '✅'
    if (!isAffected && picked) return '❌'
    return null
  }

  const renderEdges: EdgeRender[] = (content.edges ?? []).map(e => ({ ...e, color: '#9AA0A6' }))

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario */}
      <div className="bg-white rounded-3xl p-5 border-l-4 border-[#E8453C]" style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}>
        <p className="text-xs font-extrabold text-[#E8453C] uppercase tracking-wider mb-2">💥 What breaks?</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
        {failedNode && (
          <p className="text-sm font-extrabold text-[#E8453C] mt-2">
            💀 {failedNode.label} just went down. Tap every component affected.
          </p>
        )}
      </div>

      {/* Canvas */}
      <div className="bg-white rounded-3xl p-3" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
        <NodeGraph
          nodes={content.nodes}
          edges={renderEdges}
          nodeVisual={nodeVisual}
          nodeBadge={nodeBadge}
          onNodeTap={checked ? undefined : handleNodeTap}
          height={320}
        />
      </div>

      {!checked ? (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleCheck}
          disabled={selected.size === 0}
          className="w-full py-4 rounded-2xl font-extrabold text-white disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)', boxShadow: '0 4px 16px rgba(255,107,53,0.3)' }}
        >
          {selected.size === 0 ? 'Tap the affected components' : `Check blast radius (${selected.size} selected)`}
        </motion.button>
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
                {isCorrect ? 'Correct blast radius! +75 XP ⭐' : 'Not quite — +15 XP · ✅ right, ❌ wrong, dashed = missed'}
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
