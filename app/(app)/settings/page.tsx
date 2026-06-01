import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getActivePlan } from '@/lib/session-engine/plan'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: userData }, plan] = await Promise.all([
    supabase
      .from('users')
      .select('display_name, goal_type, interview_target_level, self_assessed_level, daily_target')
      .eq('id', user.id)
      .single(),
    getActivePlan(user.id, supabase),
  ])

  return (
    <SettingsClient
      email={user.email ?? ''}
      displayName={userData?.display_name ?? ''}
      goalType={userData?.goal_type ?? 'exploring'}
      interviewTargetLevel={userData?.interview_target_level ?? null}
      selfAssessedLevel={userData?.self_assessed_level ?? null}
      dailyTarget={userData?.daily_target ?? 'casual'}
      plan={plan}
    />
  )
}
