# KosKita slash commands

Custom Claude Code slash commands for the KosKita codebase. All live under `.claude/commands/`. Type `/` in Claude Code to see them in the picker.

| Command | What it does | When to use |
|---|---|---|
| `/seed-listings <count> [neighborhood]` | Generate a Supabase migration of realistic Jakarta kos buildings + units with neighborhood-accurate pricing. | Empty dev DB, demo prep, load testing. |
| `/agent-eval [glob] [--agent=both]` | Replay scenarios in `evals/scenarios/` against `assistant-chat` and `unit-concierge` edge functions, diff against expectations, write a pass/fail report. | Every prompt change, every model swap, before any agent-touching PR merges. |
| `/listing-qc <id> [--strict]` | Pre-publish QC on a unit (or building) — schema completeness, price-vs-neighborhood-median sanity, photo dedup, banned-term sniffing, geocoding bounds. | Before flipping a draft listing to `available`; nightly cron over recently-edited listings. |
| `/rls-audit [--table=<name>]` | Sweep every `public.*` table for RLS state, policy correctness, anonymous-readable PII, missing ownership checks, etc. | After any new migration that creates a table; quarterly even if nothing changed. |
| `/translate-id <text-or-key>` | EN ↔ ID translation matching the project's tone (`src/i18n/translations.ts`). Can append directly to the translations file with `--key=foo.bar`. | Every time you add UI copy, owner-facing emails, marketing pages, legal text. |
| `/concierge-trace <id-or-file>` | Replay a conversation step-by-step against the concierge agent, dump tool calls + reasoning, flag hallucinations and missed tool calls. | Whenever a user reports "the agent said something weird"; weekly sample of real conversations. |

## Suggested order to adopt them

1. **`/agent-eval`** first — baseline regression safety before you touch anything else.
2. **`/rls-audit`** — establish your security floor.
3. **`/seed-listings`** — unblock everyone working on UX without a real DB.
4. The rest as you hit the use case.

## Conventions assumed by these commands

- Supabase running locally via `bunx supabase start`; edge functions served via `bunx supabase functions serve`.
- `.env` contains `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
- Migrations are timestamped under `supabase/migrations/`.
- Eval scenarios live under `evals/scenarios/*.json`; reports under `evals/reports/`; traces under `evals/traces/`.
- Translation source of truth is `src/i18n/translations.ts`.
- Agent edge functions are `supabase/functions/assistant-chat/` and `supabase/functions/unit-concierge/`.
