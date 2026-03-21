# DesignDeck

Duolingo-style gamified system design interview prep.

## Quick Start

### 1. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **Authentication > Providers** and enable Google and GitHub
3. Go to **SQL Editor** and run the contents of `supabase/migrations/001_initial_schema.sql`
4. Copy your project URL and keys from **Settings > API**

### 2. Environment Variables

Create `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-role-key
```

### 3. Install & Run

```bash
npm install
npm run dev
```

### 4. Seed Question Data

```bash
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_SERVICE_KEY=your-service-role-key \
node scripts/seed.mjs
```

### 5. Generate More Questions

See `docs/prompt-templates.md` for content generation pipeline.

## Project Structure

See `CLAUDE.md` for full project context and coding conventions.
