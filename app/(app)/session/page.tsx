import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SessionClient from './SessionClient'

export default async function SessionPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return <SessionClient />
}
