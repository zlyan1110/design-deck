import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const DECAY_AMOUNT = 2

export async function GET(request: Request) {
  // Verify cron secret (Vercel sends this automatically)
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Use service role to bypass RLS
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  )

  const today = new Date().toISOString().split('T')[0]

  // 1. Find all overdue topic progress rows
  const { data: overdue, error: fetchError } = await supabase
    .from('user_topic_progress')
    .select('user_id, topic_id, mastery_score')
    .lt('next_review_date', today)
    .gt('mastery_score', 0)

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 })
  }

  if (!overdue || overdue.length === 0) {
    return NextResponse.json({ decayed: 0, radarUpdated: 0 })
  }

  // 2. Decay mastery scores
  const updates = overdue.map(row => ({
    user_id: row.user_id,
    topic_id: row.topic_id,
    mastery_score: Math.max(0, row.mastery_score - DECAY_AMOUNT),
  }))

  const { error: updateError } = await supabase
    .from('user_topic_progress')
    .upsert(updates, { onConflict: 'user_id,topic_id' })

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  // 3. Recompute radar_scores for affected users
  const affectedUserIds = [...new Set(overdue.map(r => r.user_id))]

  let radarUpdated = 0
  for (const userId of affectedUserIds) {
    // Get all topic progress for this user, joined with domain info
    const { data: progress } = await supabase
      .from('user_topic_progress')
      .select('mastery_score, topics!topic_id(domain_id, domains!domain_id(slug))')
      .eq('user_id', userId)

    if (!progress || progress.length === 0) continue

    // Aggregate mastery by domain slug
    const domainScores: Record<string, { sum: number; count: number }> = {}
    for (const row of progress) {
      const topics = row.topics as unknown as { domain_id: string; domains: { slug: string } } | null
      const slug = Array.isArray(topics)
        ? (topics[0] as { domains: { slug: string } } | undefined)?.domains?.slug
        : topics?.domains?.slug
      if (!slug) continue
      if (!domainScores[slug]) domainScores[slug] = { sum: 0, count: 0 }
      domainScores[slug].sum += row.mastery_score
      domainScores[slug].count++
    }

    const radarScores: Record<string, number> = {}
    for (const [slug, { sum, count }] of Object.entries(domainScores)) {
      radarScores[slug] = Math.round(sum / count)
    }

    await supabase
      .from('user_profiles')
      .update({ radar_scores: radarScores, last_updated: new Date().toISOString() })
      .eq('user_id', userId)

    radarUpdated++
  }

  return NextResponse.json({ decayed: updates.length, radarUpdated })
}
