'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/home',    label: 'Home',     icon: '🏠' },
  { href: '/session', label: 'Practice', icon: '▶️' },
  { href: '/profile', label: 'Profile',  icon: '👤' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 bg-white flex justify-around items-center h-16 z-50"
      style={{ boxShadow: '0 -4px 20px rgba(0,0,0,0.06)' }}
    >
      {TABS.map(tab => {
        const active = pathname === tab.href
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="flex flex-col items-center gap-0.5 py-2 px-6 min-w-[60px]"
          >
            <span className={`text-xl transition-all duration-150 ${active ? 'scale-110' : 'opacity-40'}`}>
              {tab.icon}
            </span>
            <span className={`text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
              active ? 'text-[#FF6B35]' : 'text-[#AFAFAF]'
            }`}>
              {tab.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
