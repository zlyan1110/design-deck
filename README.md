# DesignDeck

A Duolingo-style gamified app for system design interview prep. Daily 8-question sessions with 4 interaction types — no typing required.

## Features

- 4 question types: Concept Cards, Binary Duels, Ordering, Matching
- Spaced repetition at topic level with daily mastery decay
- XP, streaks, levels, and 8-axis radar chart
- OAuth login (Google, Apple, GitHub)
- Responsive web layout (mobile + desktop)

## Tech Stack

- **Framework**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Animations**: framer-motion
- **Database & Auth**: Supabase (PostgreSQL + Auth)
- **Deployment**: Vercel (with daily cron job)

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **Authentication > Providers** and enable Google and/or GitHub
3. Go to **Authentication > URL Configuration** and add `http://localhost:3000/**` to Redirect URLs
4. Run all migration files in order via **SQL Editor**:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_topics_unique_constraint.sql`
   - `supabase/migrations/003_interview_target_level.sql`

### 3. Environment variables

Copy the example and fill in your Supabase credentials (from **Settings > API**):

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-service-role-key
```

### 4. Seed question data

```bash
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SECRET_KEY=your-service-role-key \
node scripts/seed.mjs
```

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deployment (Vercel)

1. Import the repo in [vercel.com](https://vercel.com)
2. Set environment variables (same as `.env.local` plus `CRON_SECRET`)
3. Add your production domain to Supabase Auth Redirect URLs
4. Deploy — the daily mastery decay cron (`vercel.json`) runs automatically at 00:00 UTC

## Project Structure

```
app/
  (auth)/              Login, onboarding
  (app)/               Home, session, profile (protected)
  api/                 REST endpoints + cron
components/
  session/             ConceptCard, BinaryDuel, Ordering, Matching, etc.
  profile/             RadarChart
  ui/                  AppHeader, BottomNav, SignOutButton
lib/
  supabase/            Client/server/proxy setup
  session-engine/      Question selection, spaced repetition, XP calc
data/                  Question bank JSONs (1 per domain)
scripts/               Seed script
supabase/migrations/   SQL schema migrations
docs/                  PRD, schema docs, prompt templates
```

## Key Commands

```
npm run dev          # Dev server
npm run build        # Production build
npm run lint         # Lint check
```

## Content Generation

See [docs/prompt-templates.md](docs/prompt-templates.md) for the two-step pipeline (knowledge briefs → questions).

## Docs

- [Database Schema](docs/database-schema.md)
- [PRD Summary](docs/prd-summary.md)
- [Prompt Templates](docs/prompt-templates.md)
- [CLAUDE.md](CLAUDE.md) — project context for AI-assisted development
