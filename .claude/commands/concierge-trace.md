---
description: Replay a real user conversation through the concierge agent step-by-step and show what it saw, decided, and called
argument-hint: <conversation-id | path-to-transcript.json> [--agent=assistant|concierge]
allowed-tools: Read, Write, Bash, Glob
---

Trace a conversation through the KosKita agent to debug "why did it say that?".

## Input resolution
- If `$ARGUMENTS` looks like a UUID, fetch the conversation from logs (see "Where logs live" below).
- If it's a path, read the file directly. Accept either:
  - `evals/scenarios/*.json` shape (messages array)
  - Supabase function log dump (raw events from `bunx supabase functions logs`)
- `--agent` defaults to `concierge` (the more common debug target). Use `assistant` for the search/main chat.

## Where logs live (try in this order)
1. `supabase/_logs/` if the developer mirrored function logs locally
2. `bunx supabase functions logs unit-concierge --tail 200` (live)
3. Supabase dashboard URL — print it if you can't fetch logs and ask the developer to paste the relevant chunk

## Re-run the conversation step-by-step
For each user message in the transcript:
1. POST it to the local edge function endpoint (`http://localhost:54321/functions/v1/unit-concierge` or `/assistant-chat`).
2. Stream the response. Capture every event:
   - `text-delta` (assistant text)
   - `tool-call` (name + args)
   - `tool-result` (return value, truncated to 400 chars)
   - `finish` (stop reason)
3. Note the model's chain-of-decision: which tools did it pick, in what order, with what arguments.

## Output a step trace file
Write `evals/traces/<UTC-timestamp>-<conversation-id>.md`:

```
# Concierge trace — <conversation-id>
Agent: unit-concierge   Unit: <unit-name> (<unit-id>)
Run: <utc>

## Turn 1
**User:** <text>

**Decisions:**
  • Tool call → get_unit_details(unitId: "<id>")
    ↳ result: {price_monthly: 3500000, deposit: 3500000, ...}
  • Tool call → list_neighborhoods()
    ↳ result: [Kemang, Senopati, ...]

**Assistant:** <final text>

**Annotations:**
  - Why it called get_unit_details: user asked about pricing for a specific listing.
  - Why it called list_neighborhoods: user asked "is this area good?" — agent grounding the answer.
  - Anything that looks wrong: e.g. "tool result returned 0 units but agent claimed 3 matches".
```

Repeat per turn. End with a "Findings" section flagging:
- Hallucinated facts (assistant claimed something not in any tool result)
- Missed tool calls (e.g. user mentioned a specific listing but agent didn't call `get_unit_details`)
- Slow tool chains (>3 sequential calls when 1 would suffice)
- Language mismatches (user wrote in ID, agent replied in EN)

## Print to terminal
Just the headline + the path to the trace file:
```
✅ Traced <N> turns. Findings: <count flagged>. File: evals/traces/<file>.md
```
