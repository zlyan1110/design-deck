'use client'

import Link from 'next/link'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAFA] gap-4 px-4">
      <span className="text-5xl">🦉</span>
      <p className="text-[#3C3C3C] font-extrabold text-lg text-center">
        Something went wrong
      </p>
      <p className="text-[#AFAFAF] font-semibold text-sm text-center max-w-xs">
        {error.message || 'We hit a snag loading this page.'}
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="text-white font-extrabold px-6 py-3 rounded-2xl transition-all active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
            boxShadow: '0 4px 16px rgba(255,107,53,0.3)',
          }}
        >
          Try again
        </button>
        <Link
          href="/home"
          className="font-extrabold px-6 py-3 rounded-2xl border-2 border-[#F0F0F0] text-[#3C3C3C] transition-all active:scale-95"
        >
          Back to home
        </Link>
      </div>
    </div>
  )
}
