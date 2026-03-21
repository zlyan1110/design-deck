import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { goal_type, self_assessed_level, interview_target_level, daily_target } = await request.json()

  const { error } = await supabase
    .from('users')
    .update({
      goal_type,
      self_assessed_level,
      interview_target_level,
      daily_target,
      onboarding_completed: true,
    })
    .eq('id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
