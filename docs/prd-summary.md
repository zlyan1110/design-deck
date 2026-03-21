# DesignDeck — PRD Summary

## Product

Gamified system design interview prep app. Duolingo-style daily practice with 4 interaction types. AI-native user profiling and feedback.

## Target User

Primary: Mid-level engineers (L4/SDE2, 3-7 years) preparing for FAANG system design interviews.

## Two Modes

### Daily Practice Mode (MVP)
- 8 questions per session, 3-5 minutes
- 4 interaction types: Concept Card (swipe), Binary Duel (tap A or B), Ordering (tap-to-place), Matching (tap-to-pair)
- Session rhythm follows Peak-End Rule: easy warm-up → momentum → peak challenge → easy closer
- Hint system: 3 progressive levels per question, no skip button
- Content selection: 30-40% new knowledge, 40-50% spaced repetition review, 10-20% surprise/cross-domain

### Design Lab (Post-MVP)
- Free response + AI scoring against 5-dimension rubric
- 3 feedback personalities: Coach (encouraging), Interviewer (direct), Peer (collaborative)

## Knowledge Architecture

3 layers: Concept Atoms (L1) → Trade-off Pairs (L2) → Design Blocks (L3)
8 domains, ~80-120 topics, 500+ questions
3 difficulty tags: universal, mid, senior

## Gamification

- XP: purely cumulative, never decreases. Per-session range: 175-435 XP
- 7 levels: Starter(0) → Learner(500) → Builder(2000) → Architect(5000) → Specialist(12000) → Expert(25000) → Master(50000)
- Streak: consecutive days meeting daily goal. Timezone-aware.
- Radar chart: 8-axis mastery visualization. Scores decay when topics go unreviewed.
- Leagues (post-MVP): Bronze → Silver → Gold → Platinum → Diamond. 30 users/group, weekly.

## XP Awards
- Concept Card: 30 XP (either button)
- Binary Duel correct: 50 XP / incorrect: 10 XP
- Ordering all correct: 75 XP / errors: 10 XP
- Matching zero errors: 75 XP / with errors: 40 XP
- Hint Level 3 used: 5 XP
- Session completion bonus: 25 XP

## Onboarding (under 3 minutes)
1. Login (Google/Apple/GitHub one-click)
2. Goal setting (interview prep / skill up / exploring)
3. Level self-assessment (beginner / basics / interview-ready / experienced)
4. Diagnostic mini-session (3 questions — validates self-assessment)
5. Daily goal (casual=1 session/day, regular=2, intense=3)

## User Roles
- `user` (default): standard app experience
- `reviewer`: additional question review panel (collapsible, non-blocking)
- `admin`: reviewer features + Supabase dashboard access

Role and `is_pro` are independent. Set manually in Supabase dashboard for beta.

## Monetization (Post-MVP)
- Free: 1 session/day, Design Lab 1/week, Coach feedback only, basic radar
- Pro ($9.99/mo): unlimited sessions, unlimited Design Lab, all 3 feedback modes, detailed weekly report, streak freeze, leagues

## Spaced Repetition (Topic-level simplified SM-2)
- 3 fields: mastery_score (0-100), interval_days (float), next_review_date (date)
- All correct → interval × 2.5 (max 30 days), mastery +10-15
- Partially correct → interval × 1.5, mastery +5
- Mostly wrong → interval reset to 1, mastery -10
- Daily cron: mastery_score -= 2 for all overdue topics

## Quality Feedback
- Layer 1: 10% random thumbs up/down for all users
- Layer 2: Detailed review panel for reviewer-role users (clarity, correctness, difficulty, explanation, free comment, flag)
- Auto signals: accuracy <15% or >95%, avg_time >30s, hint_rate >60% → flag for review
