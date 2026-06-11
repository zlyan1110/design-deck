import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import AppHeader from '@/components/ui/AppHeader'
import BottomNav from '@/components/ui/BottomNav'
import DailyGoal from '@/components/home/DailyGoal'
import PlanToday from '@/components/home/PlanToday'
import { getPlanRationale } from '@/lib/session-engine/plan'

const LEVEL_NAMES = ['Starter', 'Learner', 'Builder', 'Architect', 'Specialist', 'Expert', 'Master']
const XP_THRESHOLDS = [0, 500, 2000, 5000, 12000, 25000, 50000]

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: userData }, { data: recentSessions }] = await Promise.all([
    supabase
      .from('users')
      .select('display_name, total_xp, current_streak, longest_streak, current_level, onboarding_completed, daily_target')
      .eq('id', user.id)
      .single(),
    supabase
      .from('sessions')
      .select('id, questions_correct, questions_total, xp_earned, completed_at')
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(5),
  ])

  if (!userData?.onboarding_completed) redirect('/onboarding')

  const rationale = await getPlanRationale(user.id, supabase)

  const name = userData?.display_name ?? user.email?.split('@')[0] ?? 'there'
  const xp = userData?.total_xp ?? 0
  const streak = userData?.current_streak ?? 0
  const longestStreak = userData?.longest_streak ?? 0
  const level = userData?.current_level ?? 1
  const levelName = LEVEL_NAMES[level - 1] ?? 'Master'
  const sessionsCount = recentSessions?.length ?? 0

  const xpForLevel = XP_THRESHOLDS[level - 1] ?? 0
  const xpForNext  = XP_THRESHOLDS[level] ?? null
  const levelPct   = xpForNext
    ? Math.min(100, Math.round(((xp - xpForLevel) / (xpForNext - xpForLevel)) * 100))
    : 100

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <AppHeader streak={streak} xp={xp} />

      <main className="flex-1 px-6 py-8 pb-24 md:pb-8 max-w-[960px] mx-auto w-full">
        <div className="md:grid md:grid-cols-3 md:gap-8">

          {/* Left column — main content */}
          <div className="md:col-span-2 space-y-5">

            {/* Greeting */}
            <div>
              <p className="text-[#AFAFAF] font-bold text-sm">Good day,</p>
              <h1 className="text-3xl font-black text-[#3C3C3C] capitalize">{name} 👋</h1>
            </div>

            {/* Level card */}
            <div
              className="bg-white rounded-3xl p-6"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-[#FF6B35] bg-[#FFF3EE] px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Level {level}
                  </span>
                  <span className="font-extrabold text-[#3C3C3C]">{levelName}</span>
                </div>
                <span className="text-sm font-extrabold text-[#FFB800]">{xp.toLocaleString()} XP</span>
              </div>
              <div className="h-3 bg-[#F0F0F0] rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${levelPct}%`,
                    background: 'linear-gradient(90deg, #FF6B35, #FFB800)',
                  }}
                />
              </div>
              {xpForNext && (
                <p className="text-xs text-[#AFAFAF] font-semibold mt-2">
                  {(xp - xpForLevel).toLocaleString()} / {(xpForNext - xpForLevel).toLocaleString()} XP to next level
                </p>
              )}
            </div>

            {/* Today's training plan */}
            <PlanToday rationale={rationale} />

            {/* Daily goal ring */}
            <DailyGoal
              dailyTarget={userData?.daily_target ?? 'casual'}
              completedAt={(recentSessions ?? []).map(s => s.completed_at).filter(Boolean) as string[]}
              streak={streak}
            />

            {/* Start session CTA */}
            <Link
              href="/session"
              className="block w-full text-center text-white font-black text-lg py-5 rounded-3xl transition-all active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #FF6B35, #FF8C5A)',
                boxShadow: '0 6px 24px rgba(255,107,53,0.35)',
              }}
            >
              ▶️ Start Today&apos;s Session
            </Link>
            <p className="text-center text-xs text-[#AFAFAF] font-semibold -mt-2">
              8 questions · ~5 minutes · no typing
            </p>

            {/* Recent sessions — only on desktop below CTA, on mobile it appears after right column */}
            {recentSessions && recentSessions.length > 0 && (
              <div
                className="hidden md:block bg-white rounded-3xl p-6"
                style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest">Recent Sessions</p>
                  <Link href="/profile" className="text-xs font-extrabold text-[#FF6B35] hover:underline">
                    View all
                  </Link>
                </div>
                <div className="space-y-3">
                  {recentSessions.map(s => {
                    const acc = s.questions_total > 0
                      ? Math.round((s.questions_correct / s.questions_total) * 100)
                      : 0
                    return (
                      <div key={s.id} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-[#AFAFAF] w-16">{formatDate(s.completed_at)}</span>
                        <div className="flex-1 h-2 bg-[#F0F0F0] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${acc}%`, background: 'linear-gradient(90deg, #FF6B35, #58CC02)' }}
                          />
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[#777777] font-semibold">{s.questions_correct}/{s.questions_total}</span>
                          <span className="font-extrabold text-[#FFB800]">+{s.xp_earned} XP</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right column — stats & info */}
          <div className="space-y-4 mt-6 md:mt-0">

            {/* Stats cards — stacked vertically */}
            <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
              <div
                className="bg-[#FFEEED] rounded-3xl p-4 flex items-center gap-3"
                style={{ boxShadow: '0 2px 12px rgba(232,69,60,0.1)' }}
              >
                <span className="text-3xl">🔥</span>
                <div>
                  <div className="text-2xl font-black text-[#E8453C]">{streak}</div>
                  <div className="text-xs font-extrabold text-[#E8453C] uppercase tracking-wider opacity-70">Day Streak</div>
                </div>
              </div>
              <div
                className="bg-[#FFF8E6] rounded-3xl p-4 flex items-center gap-3"
                style={{ boxShadow: '0 2px 12px rgba(255,184,0,0.1)' }}
              >
                <span className="text-3xl">⭐</span>
                <div>
                  <div className="text-2xl font-black text-[#FFB800]">{xp.toLocaleString()}</div>
                  <div className="text-xs font-extrabold text-[#FFB800] uppercase tracking-wider opacity-70">Total XP</div>
                </div>
              </div>
              <div
                className="bg-[#F0FAE8] rounded-3xl p-4 flex items-center gap-3"
                style={{ boxShadow: '0 2px 12px rgba(88,204,2,0.1)' }}
              >
                <span className="text-3xl">🏅</span>
                <div>
                  <div className="text-2xl font-black text-[#58CC02]">{longestStreak}</div>
                  <div className="text-xs font-extrabold text-[#58CC02] uppercase tracking-wider opacity-70">Best Streak</div>
                </div>
              </div>
              <div
                className="bg-[#EFF6FF] rounded-3xl p-4 flex items-center gap-3"
                style={{ boxShadow: '0 2px 12px rgba(59,130,246,0.1)' }}
              >
                <span className="text-3xl">📚</span>
                <div>
                  <div className="text-2xl font-black text-[#3B82F6]">{sessionsCount}</div>
                  <div className="text-xs font-extrabold text-[#3B82F6] uppercase tracking-wider opacity-70">Sessions</div>
                </div>
              </div>
            </div>

            {/* Motivational card */}
            <div
              className="bg-white rounded-3xl p-5"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl">🦉</span>
                <div>
                  <p className="font-extrabold text-[#3C3C3C] text-sm mb-1">
                    {streak >= 3
                      ? `${streak}-day streak! You're on fire!`
                      : streak >= 1
                      ? 'Keep the momentum going!'
                      : 'Ready to start learning?'}
                  </p>
                  <p className="text-xs text-[#AFAFAF] font-semibold leading-relaxed">
                    {streak >= 3
                      ? 'Consistency is the key to mastery. Your future self will thank you.'
                      : streak >= 1
                      ? 'One session a day builds lasting knowledge. Let\'s keep your streak alive!'
                      : 'Each session takes just 5 minutes. Small steps, big progress.'}
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>

      <BottomNav />
    </div>
  )
}
