'use client'

import { useState } from 'react'
import { Reorder, useDragControls } from 'framer-motion'
import { motion, AnimatePresence } from 'framer-motion'
import { Question, OrderingContent, OrderingItem } from '@/lib/types'
import { haptic } from '@/lib/haptics'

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

function DragItem({
  item, index, checked,
}: {
  item: OrderingItem
  index: number
  checked: boolean | null
}) {
  const controls = useDragControls()

  const bg =
    checked === null ? '#FFFFFF'
    : checked        ? '#F0FAE8'
    :                  '#FFEEED'

  const borderColor =
    checked === null ? '#F0F0F0'
    : checked        ? '#58CC02'
    :                  '#E8453C'

  const numBg =
    checked === null ? '#FF6B35'
    : checked        ? '#58CC02'
    :                  '#E8453C'

  return (
    <Reorder.Item
      value={item.id}
      dragListener={false}
      dragControls={controls}
      as="div"
    >
      <motion.div
        layout
        animate={checked === false ? { x: [0, -8, 8, -8, 0] } : { x: 0 }}
        transition={checked === false ? { duration: 0.35 } : { type: 'spring', stiffness: 300, damping: 25 }}
        className="flex items-center gap-3 rounded-2xl px-4 py-3.5 border-2 select-none"
        style={{ backgroundColor: bg, borderColor, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}
      >
        {/* Position number */}
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-black flex-shrink-0 transition-colors"
          style={{ backgroundColor: numBg }}
        >
          {index + 1}
        </div>

        <span className="text-sm text-[#3C3C3C] font-semibold flex-1 leading-relaxed">{item.text}</span>

        {checked !== null && (
          <span className="text-lg flex-shrink-0">{checked ? '✅' : '❌'}</span>
        )}

        {checked === null && (
          <button
            className="text-[#AFAFAF] touch-none cursor-grab active:cursor-grabbing p-1 flex-shrink-0 text-lg"
            onPointerDown={e => controls.start(e)}
          >
            ⠿
          </button>
        )}
      </motion.div>
    </Reorder.Item>
  )
}

export default function Ordering({ question, onDone }: Props) {
  const content = question.content as OrderingContent
  const [order, setOrder] = useState<string[]>(() =>
    shuffle(content.items.map(i => i.id))
  )
  const [checked, setChecked] = useState(false)

  const itemMap = Object.fromEntries(content.items.map(i => [i.id, i]))
  const correctOrder = [...content.items].sort((a, b) => a.correctPos - b.correctPos)
  const isAllCorrect = order.every((id, idx) => itemMap[id].correctPos === idx)

  function getItemCorrect(id: string, idx: number) {
    return itemMap[id].correctPos === idx
  }

  return (
    <div className="flex-1 flex flex-col gap-4 py-2">
      {/* Scenario */}
      <div
        className="bg-white rounded-3xl p-5 border-l-4 border-[#FFB800]"
        style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}
      >
        <p className="text-xs font-extrabold text-[#FFB800] uppercase tracking-wider mb-2">Order these steps</p>
        <p className="text-[#3C3C3C] leading-relaxed font-semibold">{content.scenario}</p>
      </div>

      {/* Draggable list */}
      <Reorder.Group
        axis="y"
        values={order}
        onReorder={setOrder}
        className="space-y-2"
        as="div"
      >
        {order.map((id, idx) => (
          <DragItem
            key={id}
            item={itemMap[id]}
            index={idx}
            checked={checked ? getItemCorrect(id, idx) : null}
          />
        ))}
      </Reorder.Group>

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
                backgroundColor: isAllCorrect ? '#F0FAE8' : '#FFEEED',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
              }}
            >
              <span className="text-2xl">🦉</span>
              <p className="font-extrabold text-sm" style={{ color: isAllCorrect ? '#58CC02' : '#E8453C' }}>
                {isAllCorrect ? 'Perfect order! +75 XP ⭐' : 'Not quite — +10 XP · Almost there!'}
              </p>
            </div>

            {!isAllCorrect && (
              <div
                className="bg-white rounded-2xl p-4"
                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
              >
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Correct order</p>
                {correctOrder.map((item, i) => (
                  <div key={item.id} className="flex gap-2 py-1.5 items-start">
                    <div className="w-5 h-5 rounded-full bg-[#FF6B35] flex items-center justify-center text-white text-[10px] font-black flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <span className="text-sm text-[#3C3C3C] font-semibold leading-relaxed">{item.text}</span>
                  </div>
                ))}
              </div>
            )}

            <div
              className="bg-white rounded-2xl p-4"
              style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
            >
              <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-2">Why?</p>
              <p className="text-sm text-[#3C3C3C] leading-relaxed font-semibold">{content.explanation}</p>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onDone(isAllCorrect)}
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

      {!checked && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => { haptic(isAllCorrect ? 'correct' : 'wrong'); setChecked(true) }}
          className="w-full text-white font-extrabold py-4 rounded-2xl"
          style={{
            background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
            boxShadow: '0 4px 16px rgba(255,107,53,0.3)',
          }}
        >
          Check Order
        </motion.button>
      )}
    </div>
  )
}
