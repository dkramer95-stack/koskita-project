---
description: Replay canned scenarios through assistant-chat and unit-concierge, diff against expected outputs
argument-hint: [scenario-glob] (default: evals/scenarios/*.json) [--agent=assistant|concierge|both]
allowed-tools: Read, Write, Bash, Glob, Grep
---

Run a regression eval against the KosKita conversational agents.

## Inputs
- **$ARGUMENTS** parses to: an optional scenario glob (default `evals/scenarios/*.json`) and an optional `--agent=assistant|concierge|both` flag (default `both`).

## Scenario file shape (read each matching file)
```json
{
  "id": "search-budget-tebet",
  "agent": "assistant" | "concierge",
  "description": "Short human-readable purpose of the test.",
  "messages": [
    { "role": "user", "content": "..." }
  ],
  "expect": {
    "language": "id" | "en" | "either",
    "must_call_tools": ["search_units"],
    "must_not_call_tools": [],
    "must_contain": ["Tebet"],
    "must_not_contain": ["Rp undefined", "$ "],
    "max_listings_mentioned_by_name": 2,
    "max_response_chars": 1200
  },
  "unit_id": "<only for agent=concierge>"
}
```

## Run loop
For each scenario file:
1. Hit the relevant edge function locally (the developer should have `bunx supabase functions serve` running). Default URLs:
   - assistant: `http://localhost:54321/functions/v1/assistant-chat`
   - concierge: `http://localhost:54321/functions/v1/unit-concierge`
   - Use `SUPABASE_ANON_KEY` from `.env` as the Authorization bearer.
2. Stream the response, collect text deltas + tool calls (the route uses Vercel AI SDK `streamText`, so look at `text-delta` and `tool-call` SSE events).
3. Evaluate against `expect`:
   - Language: detect by simple heuristic (look for Bahasa-only stopwords like "adalah", "yang", "atau" vs English stopwords).
   - Tool call lists: exact set match against the captured tool-call event names.
   - `must_contain` / `must_not_contain`: substring on the concatenated assistant text.
   - Listing count: count distinct unit names quoted in prose (rough — split on quote chars).
   - Char limit: assistant text length.
4. Record pass/fail per check with the offending substring or tool name when fail.

## Output
Write a markdown report to `evals/reports/<UTC-timestamp>.md`:
- Top: summary table — total scenarios, pass count, fail count, pass rate.
- Per scenario: ✅/❌ badge, what failed, the agent's actual final text (truncated 400 chars).
- Bottom: a short "next steps" if any failed (which scenarios to re-look at first based on impact).

Also write a JSON sidecar `evals/reports/<UTC-timestamp>.json` with the full structured results so future runs can diff.

## Bootstrap behavior
If no scenario files exist:
1. Create `evals/scenarios/` if missing.
2. Generate 6 starter scenarios covering: (a) basic budget search, (b) neighborhood + transport, (c) zero-result relaxation, (d) bilingual code-switch, (e) owner asking for pricing advice, (f) concierge answering booking math for a real unit_id.
3. Stop and tell the developer to review the scenarios before running.

## After run
Print path to the markdown report + the headline pass rate.
