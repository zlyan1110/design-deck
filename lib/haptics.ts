// Lightweight tactile feedback on answer resolution. No-ops on devices/browsers
// without the Vibration API (e.g. desktop, iOS Safari) — purely additive juice.

type HapticKind = 'correct' | 'wrong' | 'tap'

const PATTERNS: Record<HapticKind, number | number[]> = {
  correct: 25,
  wrong: [0, 35, 25, 35],
  tap: 12,
}

export function haptic(kind: HapticKind = 'tap') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(PATTERNS[kind])
  } catch {
    /* vibration not permitted — ignore */
  }
}
