# DesignDeck

A Duolingo-style gamified app for system design interview prep. Users do daily 8-question sessions with no-typing interaction types: concept cards, binary duels, ordering, matching, MCQ, plus diagramming types (wire-up = tap-to-connect architecture, failure-injection = tap the blast radius). No typing required in daily mode.

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, framer-motion
- **Backend**: Next.js API routes (no separate backend for MVP)
- **Database**: Supabase (PostgreSQL + Auth)
- **Auth**: Supabase Auth (Google, Apple, GitHub OAuth), middleware via `proxy.ts` (Next.js 16 convention)
- **Deployment**: Vercel (with daily cron for mastery decay)

## Key Commands

```
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # Lint check
npm run seed         # Import question data from data/ into Supabase
```

## Project Structure

```
app/                  # Next.js App Router pages and API routes
  (auth)/             # Login, onboarding pages
  (app)/              # Main app pages (home, session, profile)
  api/                # API routes (sessions, answers, profile)
components/           # Reusable React components
  session/            # 4 question type components (ConceptCard, BinaryDuel, Ordering, Matching)
  ui/                 # Shared UI primitives
lib/                  # Utilities, Supabase client, constants
  supabase/           # Supabase client setup, types
  session-engine/     # Session generation logic (question selection, SR algorithm)
data/                 # Question bank JSON files (1 per domain, 8 total)
scripts/              # Seed script, content generation utilities
supabase/migrations/  # SQL migration files
docs/                 # Product specs and detailed documentation
```

## Architecture Decisions

- All backend logic lives in Next.js API routes for MVP simplicity — no separate FastAPI service
- Question content stored as JSONB in a single `questions` table — `question_type` field determines structure
- User NL profile stored as markdown text in `user_profiles.profile_md` — updated by LLM post-session (post-MVP)
- Spaced repetition operates at topic level, not individual question level
- XP is purely cumulative (never decreases); radar chart mastery scores decay over time

## Coding Rules

- All code, comments, commit messages, and file content MUST be in English
- The user may give instructions in Chinese — always respond in the language the user uses, but write all code/files in English
- Use TypeScript strict mode
- Use functional React components with hooks
- Use Tailwind CSS for styling — no CSS modules or styled-components
- Use `@supabase/ssr` for server-side Supabase client
- Prefer server components; use `"use client"` only when needed (interactivity, hooks)
- API routes return typed JSON responses with proper error handling

## Important Context

- Database schema: @docs/database-schema.md
- Product requirements: @docs/prd-summary.md
- Content generation prompts: @docs/prompt-templates.md
- Question JSON format: see any file in data/ for examples

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL          # Supabase project URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  # Supabase publishable key (NOT anon key)
SUPABASE_SECRET_KEY               # Supabase service role key (server-side only)
CRON_SECRET                       # Vercel cron authorization token (production only)
```

**Important:** This project uses the newer `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` naming — do NOT use `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Gotchas

- Supabase Auth requires redirect URLs configured in dashboard — add localhost:3000 for dev
- `questions.content` JSONB has different shapes per question_type — always check type before parsing
- Ordering questions use 0-indexed `correctPos` — frontend must shuffle items before displaying
- Matching questions: right column must be shuffled, left column stays in order
- Auth middleware uses `proxy.ts` at project root (Next.js 16 convention), not `middleware.ts`
