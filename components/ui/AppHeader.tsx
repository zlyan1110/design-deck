'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import SignOutButton from '@/components/ui/SignOutButton'

const NAV_LINKS = [
  { href: '/home',    label: 'Home',     icon: '🏠' },
  { href: '/session', label: 'Practice', icon: '▶️' },
  { href: '/profile', label: 'Profile',  icon: '👤' },
]

interface Props {
  streak: number
  xp: number
}

export default function AppHeader({ streak, xp }: Props) {
  const pathname = usePathname()

  return (
    <header
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm"
      style={{ boxShadow: '0 1px 12px rgba(0,0,0,0.05)' }}
    >
      <div className="max-w-[960px] mx-auto px-6 h-16 flex items-center gap-8">
        {/* Logo */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-2xl">🦉</span>
          <span className="font-black text-[#3C3C3C] text-lg tracking-tight">DesignDeck</span>
        </div>

        {/* Desktop nav — hidden on mobile */}
        <nav className="hidden md:flex flex-1 justify-center gap-1">
          {NAV_LINKS.map(link => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-extrabold text-sm transition-all ${
                  active
                    ? 'bg-[#FFF3EE] text-[#FF6B35]'
                    : 'text-[#AFAFAF] hover:bg-[#F8F8F8] hover:text-[#3C3C3C]'
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Stats pills + sign out */}
        <div className="flex items-center gap-2 flex-shrink-0 ml-auto md:ml-0">
          <div className="flex items-center gap-1.5 bg-[#FFEEED] px-3 py-1.5 rounded-full">
            <span className="text-sm">🔥</span>
            <span className="font-extrabold text-[#E8453C] text-sm">{streak}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#FFF8E6] px-3 py-1.5 rounded-full">
            <span className="text-sm">⭐</span>
            <span className="font-extrabold text-[#FFB800] text-sm">{xp.toLocaleString()}</span>
          </div>
          <div className="hidden md:block ml-1">
            <SignOutButton className="text-xs font-extrabold text-[#AFAFAF] hover:text-[#E8453C] transition-colors px-2 py-1.5" />
          </div>
        </div>
      </div>
    </header>
  )
}
