import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VALID_GOALS = ['interview_prep', 'skill_up', 'exploring'] as const
const VALID_SELF_LEVELS = ['beginner', 'basics', 'interview_ready', 'experienced'] as const
const VALID_INTERVIEW_LEVELS = ['junior', 'mid', 'senior', 'staff'] as const
const VALID_TARGETS = ['casual', 'regular', 'intense'] as const

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { display_name, goal_type, self_assessed_level, interview_target_level, daily_target } = body

  // Validate enum fields
  if (goal_type && !VALID_GOALS.includes(goal_type)) {
    return NextResponse.json({ error: 'Invalid goal_type' }, { status: 400 })
  }
  if (daily_target && !VALID_TARGETS.includes(daily_target)) {
    return NextResponse.json({ error: 'Invalid daily_target' }, { status: 400 })
  }
  if (self_assessed_level && !VALID_SELF_LEVELS.includes(self_assessed_level)) {
    return NextResponse.json({ error: 'Invalid self_assessed_level' }, { status: 400 })
  }
  if (interview_target_level && !VALID_INTERVIEW_LEVELS.includes(interview_target_level)) {
    return NextResponse.json({ error: 'Invalid interview_target_level' }, { status: 400 })
  }

  // Validate display_name
  const trimmedName = display_name?.trim()
  if (trimmedName !== undefined && trimmedName.length > 50) {
    return NextResponse.json({ error: 'Display name must be 50 characters or fewer' }, { status: 400 })
  }

  // Build update object
  const update: Record<string, unknown> = {}

  if (trimmedName !== undefined) {
    update.display_name = trimmedName || null // empty string → null to keep email fallback
  }
  if (goal_type) {
    update.goal_type = goal_type
    // Clear the opposite level field when goal changes
    if (goal_type === 'interview_prep') {
      update.self_assessed_level = null
      if (interview_target_level) update.interview_target_level = interview_target_level
    } else {
      update.interview_target_level = null
      if (self_assessed_level) update.self_assessed_level = self_assessed_level
    }
  } else {
    // Goal didn't change, but level might have
    if (self_assessed_level) update.self_assessed_level = self_assessed_level
    if (interview_target_level) update.interview_target_level = interview_target_level
  }
  if (daily_target) update.daily_target = daily_target

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  const { error } = await supabase
    .from('users')
    .update(update)
    .eq('id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
