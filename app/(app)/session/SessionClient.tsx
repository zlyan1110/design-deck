'use client'

import { useEffect, useState, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { Question, AnswerRecord } from '@/lib/types'
import ProgressBar from '@/components/session/ProgressBar'
import HintPanel from '@/components/session/HintPanel'
import ConceptCard from '@/components/session/ConceptCard'
import BinaryDuel from '@/components/session/BinaryDuel'
import Ordering from '@/components/session/Ordering'
import Matching from '@/components/session/Matching'
import MCQ from '@/components/session/MCQ'
import WireUp from '@/components/session/WireUp'
import FailureInjection from '@/components/session/FailureInjection'
import SessionComplete from '@/components/session/SessionComplete'

// Module-scope so the time read isn't flagged as an impure call "during render".
const nowMs = () => Date.now()

type Phase = 'loading' | 'question' | 'review' | 'complete' | 'error'

export default function SessionClient() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<AnswerRecord[]>([])
  const [hintsUsed, setHintsUsed] = useState(0)
  const [totalXp, setTotalXp] = useState(0)
  const [bonusXp, setBonusXp] = useState(0)
  const [combo, setCombo] = useState(0)
  const [reviewQueue, setReviewQueue] = useState<Question[]>([])
  const [reviewIndex, setReviewIndex] = useState(0)
  const questionStartTime = useRef(nowMs())

  useEffect(() => {
    fetch('/api/sessions', { method: 'POST' })
      .then(r => r.json())
      .then(data => {
        if (data.error) { setPhase('error'); return }
        setSessionId(data.sessionId)
        setQuestions(data.questions)
        setPhase('question')
        questionStartTime.current = nowMs()
      })
      .catch(() => setPhase('error'))
  }, [])

  async function handleAnswer(isCorrect: boolean) {
    if (!sessionId) return
    const question = questions[currentIndex]
    const timeSpentMs = nowMs() - questionStartTime.current
    const newCombo = isCorrect ? combo + 1 : 0

    const res = await fetch('/api/answers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        questionId: question.id,
        questionOrder: currentIndex,
        isCorrect,
        hintsUsed,
        timeSpentMs,
        questionType: question.question_type,
        combo: newCombo,
      }),
    })
    const { xpEarned } = await res.json()
    setCombo(newCombo)
    const newAnswer: AnswerRecord = { isCorrect, xpEarned }
    const newAnswers = [...answers, newAnswer]
    setAnswers(newAnswers)
    setTotalXp(prev => prev + xpEarned)

    if (currentIndex + 1 >= questions.length) {
      await finishMain(newAnswers)
    } else {
      setCurrentIndex(prev => prev + 1)
      setHintsUsed(0)
      questionStartTime.current = nowMs()
    }
  }

  async function finishMain(allAnswers: AnswerRecord[]) {
    const questionsCorrect = allAnswers.filter(a => a.isCorrect).length
    const xpEarned = allAnswers.reduce((sum, a) => sum + a.xpEarned, 0)

    const res = await fetch(`/api/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionsCorrect,
        xpEarned,
        // Local date + offset so streak/daily-goal logic is timezone-correct.
        clientDate: new Date().toLocaleDateString('en-CA'),
        tzOffsetMinutes: new Date().getTimezoneOffset(),
      }),
    })
    const data = await res.json()
    setBonusXp(data.bonusXp ?? 0)

    // Fire-and-forget: update AI profile + radar scores
    fetch('/api/profile/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    }).catch(() => { /* non-critical, ignore errors */ })

    // Reinforcement: re-ask the questions the user missed (no XP / SR impact —
    // the official results are already recorded above).
    const missed = questions.filter((_, i) => allAnswers[i] && !allAnswers[i].isCorrect)
    if (missed.length > 0) {
      setReviewQueue(missed)
      setReviewIndex(0)
      setHintsUsed(0)
      questionStartTime.current = nowMs()
      setPhase('review')
    } else {
      setPhase('complete')
    }
  }

  function handleReviewDone() {
    if (reviewIndex + 1 >= reviewQueue.length) {
      setPhase('complete')
    } else {
      setReviewIndex(prev => prev + 1)
      setHintsUsed(0)
      questionStartTime.current = nowMs()
    }
  }

  function handleHint() {
    if (hintsUsed < 3) setHintsUsed(prev => prev + 1)
  }

  function renderQuestion(q: Question) {
    const onDone = inReview ? handleReviewDone : handleAnswer
    const props = { question: q, onDone }
    switch (q.question_type) {
      case 'concept':  return <ConceptCard {...props} />
      case 'duel':     return <BinaryDuel {...props} />
      case 'ordering': return <Ordering {...props} />
      case 'matching': return <Matching {...props} />
      case 'mcq':      return <MCQ {...props} />
      case 'wireup':   return <WireUp {...props} />
      case 'failure':  return <FailureInjection {...props} />
      default:         return null
    }
  }

  if (phase === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAFA] gap-5">
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          className="text-6xl"
        >
          🦉
        </motion.div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.2 }}
              className="w-2 h-2 rounded-full bg-[#FF6B35]"
            />
          ))}
        </div>
        <p className="text-[#AFAFAF] font-bold text-sm">Preparing your session…</p>
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAFA] gap-4 px-4">
        <span className="text-5xl">🦉</span>
        <p className="text-[#3C3C3C] font-extrabold text-lg">Oops! Something went wrong</p>
        <button
          onClick={() => window.location.reload()}
          className="text-white font-extrabold px-6 py-3 rounded-2xl"
          style={{ background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)' }}
        >
          Try again
        </button>
      </div>
    )
  }

  if (phase === 'complete') {
    return (
      <SessionComplete
        answers={answers}
        questions={questions}
        totalXp={totalXp}
        bonusXp={bonusXp}
        total={questions.length}
      />
    )
  }

  const inReview = phase === 'review'
  const currentQuestion = inReview ? reviewQueue[reviewIndex] : questions[currentIndex]
  if (!currentQuestion) return null

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Session top bar */}
      <div
        className="bg-white px-4 pt-4 pb-3 sticky top-0 z-40"
        style={{ boxShadow: '0 1px 12px rgba(0,0,0,0.05)' }}
      >
        <div className="max-w-[560px] mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Link
              href="/home"
              className="text-[#AFAFAF] font-extrabold text-lg leading-none w-8 h-8 flex items-center justify-center rounded-xl bg-[#F0F0F0] flex-shrink-0"
            >
              ×
            </Link>
            <div className="flex-1">
              {inReview ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#9B59B6]">🔁 Quick Review</span>
                  <span className="text-xs font-bold text-[#AFAFAF]">
                    {reviewIndex + 1} / {reviewQueue.length}
                  </span>
                </div>
              ) : (
                <ProgressBar current={currentIndex} total={questions.length} />
              )}
            </div>
            <AnimatePresence>
              {!inReview && combo >= 2 && (
                <motion.span
                  key="combo"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="flex-shrink-0 text-xs font-black text-white px-2.5 py-1 rounded-full"
                  style={{ background: 'linear-gradient(135deg, #FF6B35, #FFB800)' }}
                >
                  🔥 {combo}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {inReview && reviewIndex === 0 && (
            <p className="text-xs text-[#AFAFAF] font-semibold">
              Let&apos;s lock in what you missed — no pressure, this won&apos;t affect your score.
            </p>
          )}
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col px-6 pb-4 max-w-[560px] mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={inReview ? `review-${reviewIndex}` : `q-${currentIndex}`}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="flex-1 flex flex-col"
          >
            {renderQuestion(currentQuestion)}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Hints */}
      <div className="px-6 pb-6 max-w-[560px] mx-auto w-full">
        <HintPanel
          key={inReview ? `review-${reviewIndex}` : `q-${currentIndex}`}
          hints={currentQuestion.hints}
          hintsUsed={hintsUsed}
          onUseHint={handleHint}
        />
      </div>
    </div>
  )
}
