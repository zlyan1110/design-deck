'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function SignOutButton({ className }: { className?: string }) {
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <button
      onClick={handleSignOut}
      className={className ?? 'text-sm font-extrabold text-[#E8453C] hover:text-[#c93a33] transition-colors'}
    >
      Sign out
    </button>
  )
}
