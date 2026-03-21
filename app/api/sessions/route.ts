import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { selectSessionQuestions } from '@/lib/session-engine/select'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const questions = await selectSessionQuestions(user.id, supabase)

  if (questions.length === 0) {
    return NextResponse.json({ error: 'No questions available' }, { status: 404 })
  }

  const { data: session, error } = await supabase
    .from('sessions')
    .insert({
      user_id: user.id,
      questions_total: questions.length,
      session_type: 'daily',
    })
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ sessionId: session.id, questions })
}
