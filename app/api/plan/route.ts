import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getActivePlan } from '@/lib/session-engine/plan'

const VALID_TEMPLATES = ['faang_sprint', 'breadth_explore', 'weak_spots', 'balanced', 'custom']
const VALID_LEVELS = ['junior', 'mid', 'senior', 'staff']

interface PlanBody {
  template?: string
  target_company?: string | null
  target_role?: string | null
  target_level?: string | null
  interview_date?: string | null
  focus_domain_slugs?: unknown
  weak_area_mode?: boolean
  skip_mastered?: boolean
  mastered_threshold?: number
}

function buildPlanFields(b: PlanBody): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (typeof b.template === 'string' && VALID_TEMPLATES.includes(b.template)) out.template = b.template
  if (b.target_company === null || typeof b.target_company === 'string') out.target_company = b.target_company || null
  if (b.target_role === null || typeof b.target_role === 'string') out.target_role = b.target_role || null
  if (b.target_level === null || (typeof b.target_level === 'string' && VALID_LEVELS.includes(b.target_level))) {
    out.target_level = b.target_level || null
  }
  if (b.interview_date === null || (typeof b.interview_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.interview_date))) {
    out.interview_date = b.interview_date || null
  }
  if (Array.isArray(b.focus_domain_slugs)) {
    out.focus_domain_slugs = b.focus_domain_slugs.filter((s): s is string => typeof s === 'string')
  }
  if (typeof b.weak_area_mode === 'boolean') out.weak_area_mode = b.weak_area_mode
  if (typeof b.skip_mastered === 'boolean') out.skip_mastered = b.skip_mastered
  if (typeof b.mastered_threshold === 'number') {
    out.mastered_threshold = Math.min(100, Math.max(50, Math.round(b.mastered_threshold)))
  }
  return out
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const plan = await getActivePlan(user.id, supabase)
  return NextResponse.json({ plan })
}

export async function PUT(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const fields = buildPlanFields(await request.json())

  const { data: existing } = await supabase
    .from('user_plans')
    .select('id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('user_plans')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else {
    const { error } = await supabase
      .from('user_plans')
      .insert({ user_id: user.id, is_active: true, ...fields })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
