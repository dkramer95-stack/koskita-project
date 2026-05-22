---
description: Translate UI/marketing copy between English and Bahasa Indonesia, matching the project's existing tone and translation keys
argument-hint: <text-or-key> [--formality=casual|standard|formal] [--direction=auto|en2id|id2en] [--key=nav.foo.bar]
allowed-tools: Read, Edit, Grep
---

Translate **$ARGUMENTS** between EN and ID for KosKita.

## Behavior

### Mode A — translate raw text (default)
If the argument is free-text:
1. Detect source language. Heuristic: Bahasa hits like "yang", "dengan", "untuk", "adalah", "tidak"; otherwise treat as English.
2. Honor `--direction=auto|en2id|id2en` if supplied (override the detection).
3. Honor `--formality`:
   - `casual` — Jakarta-Twitter-friendly, contractions, "kamu", second-person English.
   - `standard` (default) — match `src/i18n/translations.ts` tone (warm, app UI, "kamu"/"you").
   - `formal` — legal/policy register, "Anda" / formal English.

Output BOTH languages in this format:
```
EN: <english version>
ID: <bahasa version>
```
Followed by 2–3 lines of translator notes if there's anything tricky (idioms that don't carry, IDR formatting, casing).

### Mode B — add to translations.ts
If `--key=<dot.path>` is supplied:
1. Read `src/i18n/translations.ts` and find the right alphabetical/sectional location.
2. Append the new entry as:
   ```
   '<key>': { id: '<bahasa>', en: '<english>' },
   ```
3. Match the indentation and trailing-comma style of the surrounding section.
4. Print a diff of what was added and the line number.
5. If the key already exists, **do not** overwrite — print the existing values and ask whether to replace.

## House style (use this when translating, both directions)
- Currency in prose: `Rp 2.500.000` (no `IDR`, no decimals, dot as thousands separator).
- Months/durations: ID uses "bulan" not "bln". Avoid abbreviations in UI copy.
- "Kos" stays as "kos" in English too — it's the product noun, don't translate to "boarding house" in UI.
- Microcopy buttons: imperative + short. ID: "Pesan Sekarang" not "Anda Dapat Memesan Sekarang".
- Never translate brand names: KosKita, Midtrans, MRT Jakarta, TransJakarta.
- Neighborhood names stay in their Indonesian form in both languages (Kemang, Tebet, etc.).
- For ID, prefer "kamu" except in policy/legal copy (`--formality=formal` → "Anda").
- Don't insert emoji unless the source had it.

## Reference
- `src/i18n/translations.ts` is the source of truth for in-app tone — read it before producing a final translation if you're unsure of register.
