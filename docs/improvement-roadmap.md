# DesignDeck Improvement Roadmap

> Generated from a multi-agent product audit (2026-06-01): 8 per-domain question-bank
> auditors + UX / personalization / interaction / GTM analysts, with adversarial
> fact-checking of every high-severity flagged content error (10/10 confirmed real).

## 1. Executive Summary

DesignDeck is in strong shape for a pre-launch solo build: the content bank is technically
literate ("good" across all 8 domains, ~313 questions), the daily loop is visually polished,
and the GTM white space is real and defensible. The product is held back by three correlated
weaknesses, not by quality:

1. The question bank is **mid-heavy with effectively zero failure-mode / scale depth**
   (0 staff questions, a handful of senior across 313 — the exact reasoning FAANG L4→L5 loops grade).
2. The daily loop is a **static flashcard reviewer with no adaptive difficulty, no habit
   mechanics, and no review-of-mistakes** — it looks like Duolingo but lacks Duolingo's engine.
3. **Personalization is wired up but disconnected** — mastery and radar data already exist but
   never influence selection, and a slug-mismatch bug means 7 of 8 radar axes silently render zero.

The single biggest opportunity is **the diagramming/reasoning wedge**: no competitor delivers
structured, no-typing, mobile architecture-construction practice, and DesignDeck already has the
latent data (matching pairs = component lists) and the rendering stack to build it. That, plus
the **free Readiness Radar as a viral lead magnet**, is the path to both differentiation and
growth. Fix the radar bug, ship adaptive weighting and review-of-mistakes, then build the first
construction interaction type — in that order.

## 2. Question-Bank Quality Verdict

**Overall grade: B+ / "good, ship-worthy, not yet elite."** All 8 domains rated "good."
Marked-correct answer keys are reliable in the vast majority of cases — most defects are in
*explanations and difficulty coverage*, not reversed answers. Cheap to fix, no re-architecture.

**Confirmed error counts (across ~313 questions, 8 domains):**

- **10 confirmed high-severity errors** (wrong claims / self-contradicting answer keys) — see Appendix A.
- **~48 other (medium) factual errors** (over-precise/fabricated numbers, outdated mechanisms).
- **~28 ambiguous "it-depends" questions** that violate the project's own "one defensible answer" rule.

**Systemic patterns (recur in every domain):**

1. **No staff questions anywhere, senior is starved.** 0 staff across the entire bank; ~76–85% of
   non-concept questions are "mid"; multiple topics in every domain have *zero* above-mid content.
   This is the bank's #1 structural gap for an L4-targeting-FAANG audience.
2. **Fabricated/over-precise statistics presented as sourced fact.** Netflix "75% CPU reduction,"
   GitHub "60% iteration time cut," Robinhood "10M+ concurrent connections," Kafka EOS "~25% overhead,"
   single-partition "~100MB/sec" hard ceiling, "$64/month" Pub/Sub cost. These read authoritative
   but are invented — a credibility landmine if a reviewer or user catches one.
3. **Cross-type redundancy that breaks the team's own rule.** The same tradeoff appears in both a
   duel and an MCQ in Rate Limiter, Sharding, WebSockets (SSE), and News Feed.
4. **Outdated mechanisms.** ZooKeeper-era Kafka failover (KRaft is now default), Cassandra
   "256 vnodes" (default is 16 since 4.0), GitHub rate-limiter described as token-bucket (fixed-window).

**The strategic content move:** stop authoring more mid questions. Commission **1 senior
failure-mode question per under-served topic** (~30–40 questions) and **6–10 staff questions**
across domains (multi-region, migration, cost-at-scale). Use the existing `gen-questions` skill
with a tightened prompt that *forbids unsourced precise statistics* and *requires a defensible
single answer*.

## 3. UX & Difficulty-Matching

**Verdict:** the loop is "a single-player flashcard reviewer with nice animations," not an adaptive
habit system. Problems cluster into two themes — **no adaptivity** and **no habit/loss-aversion layer**.

**Highest-leverage changes (in order):**

1. **Daily-goal ring + enforced `daily_target` (H impact / M effort).** `daily_target`
   (casual/regular/intense = 1/2/3 sessions) is collected in onboarding and *never used*. Streak
   increments on the first session of the day regardless of target. Add a "sessions today X/N" ring
   on home, gate the streak on hitting target, add a streak-at-risk banner.
2. **Review-of-wrong-answers (H / M).** Missed questions vanish — `handleAnswer` advances
   unconditionally and `SessionComplete` shows only ✅/❌ bars with no question text. Re-queue failed
   question IDs later in the same session and add a "Review your mistakes" recap reusing the
   explanation text already in the payload.
3. **Adaptive difficulty from per-user performance (H / H).** `select.ts` filters *only* by the
   static onboarding `interview_target_level`. A 100-mastery user and a 10-mastery user draw from
   the identical pool. Bias topic/question selection by `mastery_score`. (Build with Personalization §4.)
4. **Per-question spaced repetition (H / H).** SR is topic-level only, so a reliably-missed item
   gets averaged away and never resurfaces. Add `user_question_progress` with a lightweight SM-2 interval.

**Engagement "juice" (medium effort, disproportionate perceived-quality lift):**

- **Within-session combo + distinct perfect-session tier.** XP is fully deterministic and printed on
  the cards (zero anticipation). Add a consecutive-correct combo multiplier ("on fire" at 5) and
  branch an 8/8 "Perfect!" celebration — currently a flawless run looks identical to 5/8.
- **Sound + haptics.** Zero `Audio`/`navigator.vibrate` calls exist. `navigator.vibrate` on answer
  resolution is a same-day win.

**Quick wins to ship this week (all low-effort, no schema change):**

- Perfect-session screen branch at `accuracy === 100`.
- "Sessions today X/N" line under the Start CTA (data already fetched).
- `navigator.vibrate` on answer resolution in the 4 components.
- `ConceptCard` → `onDone(choice === 'got_it')` instead of always `true`, so "Not sure" feeds
  accuracy/SR (keep 30 XP either way).
- Soften HintPanel penalty copy from red "(caps XP at 5)" to "(reduces XP)".
- **Fix the streak timezone bug** (`sessions/[id]/route.ts` uses UTC date strings; PRD claims
  timezone-aware — a UTC-8 user finishing at 9pm local silently breaks their streak).

## 4. Personalization / Custom Training Plans

**Today:** onboarding/settings capture 4 scalar fields on `users`; the engine reads *only*
`interview_target_level`. `mastery_score` and `radar_scores` are computed after every session and
then ignored by selection. **Critical bug: `RadarChart` keys domains as `databases/networking/...`
but `radar_scores` is keyed by real slugs (`databases-storage`, `networking-apis`, ...), so 7 of 8
axes always render 0** — the exact data adaptive personalization depends on is mis-displayed.

**Recommended system — phased:**

**Phase 1 (Now, low effort, no/minimal schema):**

- **Fix the RadarChart slug mismatch** — one-line-per-key edit; instantly revives 7 dead axes.
  *Prerequisite for everything weak-area-related.*
- **Centralize** the duplicated `GOALS/LEVELS/TARGETS` + a canonical `DOMAINS = [{slug, label}]`
  list into `lib/constants.ts` before plan UI multiplies the copy-paste.
- **Weak-area weighting in `select.ts` with no schema change:** the engine already loads
  `user_topic_progress`; multiply per-topic pick probability by `(1 + (100 - mastery)/50)` and
  zero out topics with `mastery >= 85` that aren't due. Turns the radar into a feedback loop.

**Phase 2 (Next, medium effort — the foundation):**

- **`user_plans` table** (one migration): `template` (faang_sprint/breadth_explore/weak_spots/custom),
  `target_company`, `target_role`, `target_level`, `interview_date`, `focus_domain_slugs text[]`,
  `weak_area_mode bool`, `skip_mastered bool`, `mastered_threshold int`. Unique partial index
  `where is_active = true`. Owner-only RLS mirroring `sessions`.
- **Rewrite `select.ts` to a weighted topic-scoring engine** driven by the active plan: `base=1`;
  `×3` if domain in focus set; `×2` if SR-due; `×(1+(100−mastery)/50)` if weak-area mode;
  `=0` if mastered+not-due+skip_mastered; countdown pacing if `interview_date` set. Push a
  `topics→domains` filter into the query when `focus_domain_slugs` is non-empty. Return a
  **"plan rationale"** object (`{focusDomains, dueCount, newCount, weakBoosted}`).
- **"Your Plan Today" preview card on home + `GET /api/plan/preview`** (dry-run of the scorer):
  "🎯 Today: 3 Caching · 2 Databases · 2 review · 1 wildcard" + countdown.
- **Onboarding focus-domain + template step; Settings "Training Plan" section.**

**Phase 3 (Later):** plan-coverage cron (on-track/behind state), and tie selection to the
per-question SR table from §3.

## 5. Interaction Innovation — The Diagramming Wedge

This is the strategic differentiator. Every serious diagramming/reasoning tool is desktop-first +
freeform + AI/human-graded. **No one delivers structured, deterministic, no-typing architecture
practice in a 3–5 min mobile session.** DesignDeck's wedge is decomposing "draw + reason" into
auto-gradable tap micro-mechanics.

**Build first, in this order:**

1. **Shared node-graph renderer (foundational infra, M effort).** Fixed-coordinate nodes + SVG
   edges + tap capture. *The* dependency — unlocks 4 of the high/medium-impact types. Build once.
2. **Wire-Up the Architecture (`wireup`, H impact / M effort).** Tap source node → target node to
   draw directed edges; correct snap green on submit. The closest no-typing analog to whiteboard
   wiring. Fully deterministic. **Seed first questions from existing matching-question data** —
   the URL Shortener matching pairs already enumerate the real components (LB, Redis, Snowflake, Kafka).
3. **What Breaks When X Dies? (`failure`, H impact / M effort).** Static correct architecture, one
   node killed, user multi-selects affected components → blast radius revealed. Trains the exact
   fault-tolerance rubric line the question bank is most starved on. Shares the renderer.

**Also high-value, independently shippable:**

- **Back-of-Envelope estimation (`estimation`, H / M)** — steppers + log-slider with
  order-of-magnitude tolerance. Fills the mandatory capacity-planning gap; needs *no* graph renderer.
- **Trade-off Dial (`tradeoff_dial`, M / Low)** — fastest win: a single slider with pre-authored
  consequence bands, no canvas. Adds spectrum trade-off reasoning no current type covers.

**Pacing note:** these are higher-effort than a swipe; slot them as the session "peak" item and
give them their own XP tier (50–75 XP) so they don't break the Peak-End rhythm or the 175–435 XP band.

The chained sequence (Estimation → Build → Wire-Up → Trace → Failure + Dial → Fix-It) becomes a
"Design Sprint" on one topic — the structured, auto-graded on-ramp to the post-MVP Design Lab, and
it generates labeled training data for the future LLM grader.

## 6. GTM

**The wedge:** the only Duolingo-for-system-design — mobile-first, gamified, no-typing, 3–5 min
daily habit. Every incumbent (Hello Interview, Exponent, ByteByteGo, Educative/Grokking,
interviewing.io, Design Gurus) is desktop/web, long-form, and session-heavy.

**Sharpest value prop:** *"Keep your system design sharp in 5 minutes a day — on your phone, no
typing, no fluff."* Frame the enemy as **forgetting/cramming-and-blanking**. Position explicitly as
a **complement** ("read ByteByteGo on weekends, drill it daily on DesignDeck") — neutralizes the
"tap-quiz isn't serious prep" objection *and* turns incumbents into referral partners.

**Top 3 channels (zero-budget solo founder):**

1. **Reddit** (r/cscareerquestions, r/ExperiencedDevs, r/leetcode) — highest-intent, free; lead
   with the free radar tool + build-in-public, never a sales pitch.
2. **X / build-in-public** — daily progress, shareable question screenshots; cheap and compounding.
3. **SEO long-tail** — turn the 500+ questions / 80–120 topics into indexable per-topic pages
   ("Kafka vs RabbitMQ for interviews"). The only durable moat a solo founder can build cheaply.

**The flagship asset:** a **free, no-login "System Design Readiness Radar"** — 2-min scorecard
outputting the 8-axis chart with a shareable OG image. SEO hook, conversion magnet, *and* viral
artifact in one build. (Depends on the radar slug bug being fixed first — §4.)

**Launch sequence:** Waitlist + build-in-public (weeks 1–6, ~400–500 signups via the radar tool) →
seed a 50–100 person beta Discord → daily Product Hunt engagement for 30 days → PH launch
Tue–Thu 12:01am PST with an embedded interactive demo → pitch dev newsletters using radar aggregate
data as the press hook.

**Monetization:** stay **100% free through launch**; introduce Pro only after D7 retention proves
out (~1k WAU). **Never gate sharing.** Strongly consider an **annual/lifetime price** (~$60–80) over
$9.99/mo — interview prep is episodic. North star: **WAU completing ≥4 sessions/week**; activation
metric: **7-day-streak establishment rate**. Stand up PostHog free tier now.

## 7. Prioritized Roadmap

Ordered by impact-per-effort. **NOW** = this week/sprint; **NEXT** = next 4–8 weeks (pre/at launch);
**LATER** = post-launch / post-MVP.

### Quick wins — implement this week (all Low effort)

| Initiative | Impact | Effort | Phase |
|---|---|---|---|
| Fix RadarChart slug mismatch (7 dead axes) | H | L | Now |
| Fix streak timezone bug (UTC → local) | M | L | Now |
| Fix the 2 Cloud MCQ answer-key defects (CI/CD, Monitoring) | H | L | Now |
| Remove fabricated stats (Netflix 75%, GitHub 60%, Robinhood 10M) | M | L | Now |
| Perfect-session 8/8 celebration tier | M | L | Now |
| "Sessions today X/N" line on home CTA | M | L | Now |
| Sound + haptics on answer resolution | M | L | Now |
| ConceptCard reports honest self-assessment | L | L | Now |
| Weak-area weighting in select.ts (no schema change) | H | L | Now |
| Centralize GOALS/LEVELS/DOMAINS constants | L | L | Now |
| Soften hint-penalty copy + streak-at-risk banner | M | L | Now |

### Larger bets

| Initiative | Impact | Effort | Phase |
|---|---|---|---|
| Daily-goal ring + enforce `daily_target` (streak gating) | H | M | Now/Next |
| Review-of-wrong-answers (in-session requeue + end recap) | H | M | Next |
| Within-session combo + "on fire" multiplier | H | M | Next |
| Free Readiness Radar lead magnet + OG share cards | H | M | Next |
| Author senior + staff questions (~40–50 across all domains) | H | M | Next |
| Fix remaining high/medium content errors (Appendix A #3–10) + de-dup cross-type | M | M | Next |
| `user_plans` table + plan UI (onboarding/settings) | H | M | Next |
| Rewrite select.ts → weighted plan-scoring engine | H | H | Next |
| "Your Plan Today" preview card + `/api/plan/preview` | H | M | Next |
| Shared node-graph renderer (foundational infra) | H | M | Next |
| Wire-Up interaction type | H | M | Next/Later |
| Failure-Injection ("What breaks when X dies?") | H | M | Later |
| Back-of-Envelope estimation type (no renderer dep) | H | M | Later |
| Trade-off Dial (fastest new type) | M | L | Next |
| Per-question SR (`user_question_progress` + SM-2) | H | H | Later |
| Onboarding diagnostic mini-session (PRD step 4) | M | H | Later |
| Programmatic SEO content engine (question bank → pages) | H | H | Later |
| Remaining new interaction types (Build, Trace, Fix-It) + Design Sprint | M | M–H | Later |
| Plan-coverage cron + on-track/behind state | M | M | Later |

### The opinionated through-line

**Now:** clear the credibility landmines (answer-key bugs, fabricated stats, radar bug) and ship the
free habit/feedback wins that need no schema. **Next (the launch quarter):** the two foundational
rewrites — the plan-driven adaptive `select.ts` and the shared node-graph renderer + first
construction type — plus the Readiness Radar that powers the GTM motion, and the senior/staff
content fill. **Later:** per-question SR and the full Design Sprint ladder that bridges to Design Lab.

Do not build per-question SR or the diagnostic before launch. Resist authoring more mid questions;
every new content dollar should buy senior/staff depth.

---

## Appendix A — 10 Confirmed High-Severity Content Errors

Each was flagged by a domain auditor and independently confirmed by a skeptic agent that re-read the
source file. Listed with the precise fix.

1. **Caching · Cache Strategies (ordering).** Cache-Aside read-path explanation falsely claims
   populate-on-miss "avoids a race where two concurrent callers both miss and query the DB." It does
   not — that is exactly the Cache Stampede problem. *Fix:* remove the false race claim; note
   cache-aside alone does not prevent the dogpile.
2. **Caching · Cache Stampede (duel).** "Financial dashboard, users must always see latest balance"
   marks Probabilistic Early Expiry correct, claiming "no stale-serve window." XFetch is
   probabilistic and TTL caching is inherently stale between refreshes. *Fix:* reframe to a
   stampede-smoothness comparison, or make write-through/event invalidation the correct answer; drop
   the "always fresh" guarantee.
3. **Cloud & Infra · CI/CD Pipeline (mcq).** `correctId = d` (feature flag) but the scenario never
   states a flag exists; explanation openly hedges. *Fix:* change `correctId` to `b` (container image
   rollback, `kubectl rollout undo`, <1 min, inside the 5-min SLA); move the flag insight to a hint.
4. **Cloud & Infra · Monitoring & Alerting (mcq).** Scenario says error rate shows no anomalies, but
   the "correct" alert requires `error_rate > 1%` — so it would never fire on the real latency-only
   incident. *Fix:* drop the `AND error_rate > 1%` conjunct; gate on `p99 > 2s AND sustained > 5 min`.
   (Also fix the related burn-rate "5× = ~4 days" → 6 days in the Monitoring duel.)
5. **Distributed Systems · Consistent Hashing (matching).** Same card says ring is 2^32 (pair/brief)
   and 2^64 (explanation). *Fix:* make the generic pair number-free; attach the 64-bit Murmur3 token
   range only when naming Cassandra.
6. **Messaging & Streaming · Kafka vs RabbitMQ (duel).** Cites `zookeeper.session.timeout.ms ~30s` as
   THE detection mechanism — outdated (KRaft is default; ZK default is 18s) and the "30s/60s SLA" chain
   is fabricated. *Fix:* describe failover via missed heartbeats + ISR election, "seconds-to-tens-of-
   seconds depending on partition count"; keep answer A justified as the only plausible-SLA option.
7. **Messaging & Streaming · Pub/Sub Pattern (duel).** Conflates topic vs subscription retention and
   mis-scales cost ("$64/month"). *Fix:* name the subscription's `messageRetentionDuration` (default
   7d, up to 31d); drop or qualitatively reframe the dollar figure (Pub/Sub is throughput-dominated).
8. **Networking & APIs · gRPC (concept).** Fabricated "Netflix 75% CPU reduction" in 3 places.
   *Fix:* keep the mechanism (binary Protobuf 3–10× smaller, faster parsing, HTTP/2 multiplexing);
   remove the invented number.
9. **Networking & APIs · REST vs GraphQL (duel).** Fabricated "GitHub reported 60% backend iteration
   time cut." *Fix:* replace with the verifiable fact that GitHub ships a public GraphQL API (v4), or
   delete the sentence.
10. **Scalability Patterns · Backpressure (mcq).** Uses HTTP 429 (rate-limit) where the rest of the
    domain uses 503 for capacity rejection, and distractor (a) "scale consumers 5×" is a genuinely
    valid fix, making it "it-depends." *Fix:* change 429 → 503 (with Retry-After); sharpen the stem to
    "propagates a backpressure signal upstream to the producer" so scaling consumers is clearly not the answer.
