# Database Migrations Guide

## Workflow
We use Supabase migrations to manage the database schema.

### 1. Creating a Migration
To create a new migration, use the Supabase CLI (if installed) or manually create a file in `supabase/migrations`.

Format: `<timestamp>_description.sql`
Example: `20240101120000_create_initial_schema.sql`

### 2. Applying Migrations
Migrations are applied in alphabetical order (by timestamp).
- **Local:** `npx supabase db reset` (applies all) or `npx supabase migration up`.
- **Remote:** specific CI/CD pipeline or via Supabase Dashboard (if using hosted).

### 3. Strict Rules
- **Never edit an applied migration.** Create a new one to fix issues.
- **Idempotency:** Use `IF NOT EXISTS` where possible, or rely on the migration history table.
- **RLS Policies:** Every table must have RLS enabled and explicit policies.
- **Types:** Always regenerate TypeScript types after a migration:
  `npm run db:types:local` or `npm run db:types:remote`

## Current Schema
The current schema includes:
- `profiles` (extends `auth.users`)
- `decks` & `cards` (core content)
- `study_progress` (SM-2 data)
- `review_logs` (history)
