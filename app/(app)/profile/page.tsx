import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import AppHeader from '@/components/ui/AppHeader'
import BottomNav from '@/components/ui/BottomNav'
import RadarChart from '@/components/profile/RadarChart'
import SignOutButton from '@/components/ui/SignOutButton'

const XP_THRESHOLDS = [0, 500, 2000, 5000, 12000, 25000, 50000]
const LEVEL_NAMES = ['Starter', 'Learner', 'Builder', 'Architect', 'Specialist', 'Expert', 'Master']

const GOAL_LABELS: Record<string, string> = {
  interview_prep: '🎯 Interview Prep',
  skill_up: '📈 Skill Up',
  exploring: '🧭 Exploring',
}
const TARGET_LABELS: Record<string, string> = {
  junior: 'Junior / L3', mid: 'Mid / L4', senior: 'Senior / L5', staff: 'Staff / L6+',
}

function levelProgress(totalXp: number, level: number) {
  const idx = level - 1
  const current = XP_THRESHOLDS[idx] ?? 0
  const next = XP_THRESHOLDS[idx + 1]
  if (!next) return { pct: 100, xpInLevel: totalXp - current, xpNeeded: 0 }
  const xpInLevel = totalXp - current
  return { pct: Math.min(100, Math.round((xpInLevel / (next - current)) * 100)), xpInLevel, xpNeeded: next - current }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: userData }, { data: profile }, { data: sessions }] = await Promise.all([
    supabase
      .from('users')
      .select('display_name, total_xp, current_level, current_streak, longest_streak, goal_type, interview_target_level, created_at')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_profiles')
      .select('radar_scores')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('sessions')
      .select('id, questions_correct, questions_total, xp_earned, completed_at')
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(5),
  ])

  const name = userData?.display_name ?? user.email?.split('@')[0] ?? 'there'
  const xp = userData?.total_xp ?? 0
  const level = userData?.current_level ?? 1
  const streak = userData?.current_streak ?? 0
  const longestStreak = userData?.longest_streak ?? 0
  const radarScores = (profile?.radar_scores as Record<string, number>) ?? {}
  const { pct, xpInLevel, xpNeeded } = levelProgress(xp, level)
  const levelName = LEVEL_NAMES[level - 1] ?? 'Master'
  const nextLevelName = LEVEL_NAMES[level] ?? null
  const initials = name.slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <AppHeader streak={streak} xp={xp} />

      <main className="flex-1 px-6 py-6 pb-24 md:pb-8 max-w-[960px] mx-auto w-full">
        <div className="md:grid md:grid-cols-5 md:gap-6">

          {/* Left column */}
          <div className="md:col-span-3 space-y-4">

            {/* Profile header card */}
            <div
              className="bg-white rounded-3xl p-5 flex items-center gap-4"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-white font-black text-xl flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #FF6B35, #FFB800)' }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-black text-[#3C3C3C] capitalize truncate">{name}</h1>
                {userData?.goal_type && (
                  <p className="text-sm text-[#777777] font-semibold">
                    {GOAL_LABELS[userData.goal_type]}
                    {userData.goal_type === 'interview_prep' && userData.interview_target_level
                      ? ` · ${TARGET_LABELS[userData.interview_target_level]}`
                      : ''}
                  </p>
                )}
              </div>
              <Link
                href="/settings"
                className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F0F0F0] transition-colors text-[#AFAFAF] hover:text-[#777777]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </Link>
            </div>

            {/* Level progress card */}
            <div
              className="bg-white rounded-3xl p-5 space-y-3"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-[#FF6B35] bg-[#FFF3EE] px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Level {level}
                  </span>
                  <span className="font-extrabold text-[#3C3C3C]">{levelName}</span>
                </div>
                <span className="font-extrabold text-[#FFB800]">{xp.toLocaleString()} XP</span>
              </div>
              <div className="h-3 bg-[#F0F0F0] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #FF6B35, #FFB800)' }}
                />
              </div>
              {nextLevelName ? (
                <p className="text-xs text-[#AFAFAF] font-semibold">
                  {xpInLevel.toLocaleString()} / {xpNeeded.toLocaleString()} XP · Next: {nextLevelName}
                </p>
              ) : (
                <p className="text-xs text-[#AFAFAF] font-semibold">Max level reached 🏆</p>
              )}
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { emoji: '🔥', value: streak,        label: 'Streak',      bg: '#FFEEED', color: '#E8453C' },
                { emoji: '🏅', value: longestStreak,  label: 'Best Streak', bg: '#FFF8E6', color: '#FFB800' },
                { emoji: '📚', value: sessions?.length ?? 0, label: 'Sessions', bg: '#F0FAE8', color: '#58CC02' },
              ].map(s => (
                <div
                  key={s.label}
                  className="rounded-3xl p-4 text-center"
                  style={{ backgroundColor: s.bg, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}
                >
                  <div className="text-xl mb-1">{s.emoji}</div>
                  <div className="text-xl font-black" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: s.color, opacity: 0.7 }}>
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Recent sessions */}
            {sessions && sessions.length > 0 && (
              <div
                className="bg-white rounded-3xl p-5"
                style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
              >
                <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-3">Recent Sessions</p>
                <div className="space-y-3">
                  {sessions.map(s => {
                    const acc = s.questions_total > 0
                      ? Math.round((s.questions_correct / s.questions_total) * 100)
                      : 0
                    return (
                      <div key={s.id} className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#AFAFAF] w-14">{formatDate(s.completed_at)}</span>
                        <div className="flex-1 mx-3 h-2 bg-[#F0F0F0] rounded-full overflow-hidden">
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

            {/* Sign out */}
            <div
              className="bg-white rounded-3xl p-5 flex items-center justify-between"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">🚪</span>
                <span className="font-extrabold text-[#3C3C3C] text-sm">Sign out of your account</span>
              </div>
              <SignOutButton />
            </div>

          </div>

          {/* Right column — radar chart */}
          <div className="md:col-span-2 mt-4 md:mt-0">
            <div
              className="bg-white rounded-3xl p-5 sticky top-24"
              style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}
            >
              <p className="text-xs font-extrabold text-[#AFAFAF] uppercase tracking-widest mb-3">Domain Mastery</p>
              <div className="flex justify-center px-8 overflow-visible">
                <RadarChart scores={radarScores} />
              </div>
              {Object.keys(radarScores).length === 0 && (
                <p className="text-xs text-center text-[#AFAFAF] font-semibold mt-1">
                  🦉 Complete sessions to build your mastery profile
                </p>
              )}
            </div>
          </div>

        </div>
      </main>

      <BottomNav />
    </div>
  )
}
