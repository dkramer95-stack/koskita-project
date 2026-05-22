---
description: Generate realistic Jakarta kos buildings + units seed data
argument-hint: <count> [neighborhood] (e.g. "20" or "10 Tebet")
allowed-tools: Read, Write, Bash, Glob
---

Generate **$ARGUMENTS** of realistic Jakarta kos seed data and write it as a Supabase migration.

## Required reading first (do this before generating data)
1. Read the latest schema for buildings + units from the most recent `supabase/migrations/*.sql` files (`buildings` columns + `units` columns + the `unit_status` enum). Don't assume — column names and types matter.
2. Read `supabase/functions/assistant-chat/index.ts` to see what neighborhoods/transport hubs the agent expects to exist (look at `list_neighborhoods` and `list_transport_hubs` tool implementations). Match those names exactly.

## Generation rules
- **Neighborhoods**: if the user passed one as the 2nd arg, restrict to that. Otherwise rotate across Kemang, Senopati, Tebet, Kelapa Gading, Kuningan, Menteng, Cipete, Kebayoran Baru, Pondok Indah, Cilandak.
- **Buildings**: 1 building per 2–4 units. Address must look real for the neighborhood (use a plausible Jl. ___ name). Lat/long should fall inside the neighborhood's bounding box.
- **Pricing in IDR (BIGINT, no decimals)** — track neighborhood median for the room type:
  - Kemang / Senopati / Menteng / Pondok Indah: standard room Rp 3.5–6M, AC Rp 4.5–8M, deluxe Rp 6–12M
  - Tebet / Kuningan / Kebayoran / Cipete: Rp 2.5–5M / 3.5–6.5M / 5–9M
  - Kelapa Gading / Cilandak: Rp 2.2–4M / 3–5.5M / 4.5–8M
  - `deposit` = 0.5–1× monthly. `utilities` = Rp 150k–400k.
- **Room types**: rotate `Standard`, `AC`, `Deluxe`, `Ensuite` (or whatever values the existing enum/constraint allows — verify in the schema).
- **Amenities**: pick 3–7 from `["AC","WiFi","Kamar mandi dalam","Lemari","Meja belajar","Kasur","Dapur bersama","Laundry","Parkir motor","Parkir mobil","CCTV","Akses 24 jam","Air panas","Cleaning service"]`.
- **Photos**: `https://picsum.photos/seed/<unique-token>/800/600` × 3–5 per unit. Use distinct seeds.
- **Bilingual descriptions**: 60% Bahasa Indonesia, 40% English. Mention nearby transport (MRT/TransJakarta) when relevant.
- **owner_id**: leave as a placeholder `$SEED_OWNER_ID` constant at the top of the migration so the developer can replace it with a real auth.users uuid (or `auth.uid()` inside an authenticated psql session).

## Output
- Write a new migration file: `supabase/migrations/<YYYYMMDDHHmmss>_seed_listings_$ARGUMENTS.sql`
  - Use UTC timestamp matching the existing migration naming convention (look at the latest filename for format).
- Top of file: a comment block listing what was generated (counts per neighborhood, room type distribution).
- Insert buildings first (capture each id into a CTE or variable), then units referencing those building ids.
- Wrap in a single transaction (`BEGIN; ... COMMIT;`).
- End with a `SELECT count(*) FROM public.units;` sanity query for the developer to run after apply.

## After writing
Print:
- Path to the new migration file
- The total counts (buildings, units, per-neighborhood breakdown)
- Exact command to apply: `bunx supabase db push` (or `bunx supabase migration up`)
- A reminder to set `$SEED_OWNER_ID` to a real uuid first.
