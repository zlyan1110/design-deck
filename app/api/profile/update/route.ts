import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { sessionId } = await request.json()
  if (!sessionId) return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 })

  // 1. Fetch current profile
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('profile_md, radar_scores')
    .eq('user_id', user.id)
    .single()

  const currentProfile = profile?.profile_md ?? ''

  // 2. Fetch the completed session with its answers + question details
  const { data: session } = await supabase
    .from('sessions')
    .select('questions_correct, questions_total, xp_earned, completed_at')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .not('completed_at', 'is', null)
    .single()

  if (!session) return NextResponse.json({ error: 'Session not found or not completed' }, { status: 404 })

  const { data: answers } = await supabase
    .from('session_answers')
    .select('question_id, is_correct, hints_used, time_spent_ms, questions!question_id(question_type, content, topics!topic_id(name, domains!domain_id(name)))')
    .eq('session_id', sessionId)
    .order('question_order', { ascending: true })

  // 3. Build session summary for Claude
  const questionSummaries = (answers ?? []).map((a) => {
    const q = a.questions as unknown as {
      question_type: string
      content: Record<string, unknown>
      topics: { name: string; domains: { name: string } }
    } | null
    const topicName = q?.topics?.name ?? 'Unknown'
    const domainName = q?.topics?.domains?.name ?? 'Unknown'
    const qType = q?.question_type ?? 'unknown'

    return {
      domain: domainName,
      topic: topicName,
      type: qType,
      correct: a.is_correct,
      hintsUsed: a.hints_used,
      timeMs: a.time_spent_ms,
    }
  })

  const sessionSummary = {
    accuracy: `${session.questions_correct}/${session.questions_total}`,
    xpEarned: session.xp_earned,
    completedAt: session.completed_at,
    questions: questionSummaries,
  }

  // 4. Fetch user stats for context
  const { data: userData } = await supabase
    .from('users')
    .select('display_name, total_xp, current_level, current_streak, goal_type, interview_target_level')
    .eq('id', user.id)
    .single()

  // 5. Call Claude to generate updated profile
  const apiKey = process.env.ANTHROPIC_API_KEY
  let updatedProfile = currentProfile

  if (apiKey) {
    try {
      const anthropic = new Anthropic({ apiKey })

      const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `You are updating a learner profile for a system design interview prep app called DesignDeck.

## Current Profile
${currentProfile || '(No profile yet — this is the user\'s first session.)'}

## User Info
- Name: ${userData?.display_name ?? 'Unknown'}
- Level: ${userData?.current_level ?? 1} (${userData?.total_xp ?? 0} XP)
- Streak: ${userData?.current_streak ?? 0} days
- Goal: ${userData?.goal_type ?? 'not set'}${userData?.interview_target_level ? ` (target: ${userData.interview_target_level})` : ''}

## Latest Session Results
${JSON.stringify(sessionSummary, null, 2)}

## Instructions
Write an updated learner profile in markdown (max 300 words). The profile should:
1. Summarize the learner's overall strengths and weaknesses across system design domains
2. Note any patterns (e.g., consistently fast/slow on certain topics, heavy hint usage, improving/declining accuracy)
3. Identify 2-3 specific areas to focus on next
4. Be written in second person ("You are strong in...", "You should focus on...")
5. Merge insights from the current profile with the new session data — don't discard prior observations unless contradicted
6. If this is the first session, build the profile from scratch based on available data

Output ONLY the updated markdown profile, no preamble or explanation.`,
          },
        ],
      })

      updatedProfile = message.content[0]?.type === 'text' ? message.content[0].text : currentProfile
    } catch (err) {
      console.error('Claude API failed, keeping current profile:', err)
    }
  }

  // 6. Also recompute radar_scores while we're here
  const { data: progress } = await supabase
    .from('user_topic_progress')
    .select('mastery_score, topics!topic_id(domain_id, domains!domain_id(slug))')
    .eq('user_id', user.id)

  const domainScores: Record<string, { sum: number; count: number }> = {}
  for (const row of progress ?? []) {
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

  // 7. Save updated profile + radar scores
  await supabase
    .from('user_profiles')
    .update({
      profile_md: updatedProfile,
      radar_scores: radarScores,
      last_updated: new Date().toISOString(),
    })
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}
