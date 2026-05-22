---
description: Pre-publish QC on a unit or building (data quality, price sanity, photo dedup, banned terms)
argument-hint: <unit-id | building-id> [--strict]
allowed-tools: Read, Bash, Grep
---

Run a quality-control sweep on **$ARGUMENTS** before it goes live.

## Resolve the input
- The first arg is a UUID. Try `units` first (it's the more common case); if not found, try `buildings`.
- `--strict` flag = treat warnings as failures (use for production listings, not drafts).

## Required reads
- Use the Supabase REST API or `bunx supabase db query` to fetch:
  - The unit row (`id, building_id, name, room_type, size_sqm, price_monthly, deposit, utilities, amenities, status, photos`)
  - The parent building (`id, name, address, latitude, longitude, photos, description`)
  - Median `price_monthly` for the same `room_type` within ~3 km of this building (haversine via `latitude/longitude`) — for the "price way off median" check.

## Checks to run

### Hard fails (always)
- `name` empty or < 3 chars
- `price_monthly` ≤ 0 or > Rp 25,000,000 (likely a unit error — Jakarta kos cap)
- `room_type` empty
- `photos` array empty
- Parent building `address` empty
- Building `latitude`/`longitude` both null (geocoding never ran)

### Warnings (fails only with `--strict`)
- < 3 photos
- All photos same domain AND filename suffix repeats (likely uploaded once and duplicated)
- Photo URLs that don't resolve (HEAD request returns non-2xx) — sample up to 5
- Description < 80 chars (low effort)
- Description contains banned terms (case-insensitive): `["whatsapp.me","wa.me","cash only","under the table","no questions","jangan tanya"]` (scam smell)
- `price_monthly` differs from the local-neighborhood median by > 2× in either direction
- `amenities` array empty or has only 1 item (most kos have ≥ 3)
- Description has no Bahasa Indonesia content AND no English content detectable (i.e. it's just a copy-paste of amenities)
- `utilities` field is 0 — likely missing rather than truly inclusive; flag for confirmation

### Geocoding sanity
- Building lat must be in `[-6.40, -6.05]` and lng in `[106.65, 107.05]` (rough Jakarta bounding box). Outside → fail.

## Output (printed to terminal)
```
═══ Listing QC: <unit name> (<unit id>) ═══
Building: <building name>, <neighborhood>
Price: Rp X,XXX,XXX/month  (neighborhood median: Rp Y,YYY,YYY)

❌ HARD FAILS (N)
  • <description of failure>
⚠️  WARNINGS (M)
  • <description>
✅ PASSED (K checks)

Verdict: BLOCK PUBLISH  |  PUBLISH WITH FIXES  |  CLEAR TO PUBLISH
```

Always finish with a one-line summary line a CI script could grep, e.g.:
`QC_RESULT unit_id=<uuid> verdict=BLOCK hard_fails=3 warnings=1`
