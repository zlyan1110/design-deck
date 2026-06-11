import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getPlanRationale } from '@/lib/session-engine/plan'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rationale = await getPlanRationale(user.id, supabase)
  return NextResponse.json({ rationale })
}
