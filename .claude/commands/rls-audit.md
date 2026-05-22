---
description: Audit Supabase RLS policies for missing or over-permissive rules across all public tables
argument-hint: [--table=<name>] (optional, scope to one table)
allowed-tools: Read, Bash, Glob, Grep
---

Audit Row Level Security across the KosKita Supabase schema.

## Inputs
- `$ARGUMENTS` may contain `--table=<name>` to scope the audit to a single table; otherwise audit every `public.*` table.

## Sources of truth (in priority order)
1. Live database: `bunx supabase db query "SELECT ..."` — see queries below. Prefer this when available.
2. Migration files in `supabase/migrations/` — fall back if no DB connection.

## Queries to run

### Tables and RLS state
```sql
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname;
```

### Policies per table
```sql
SELECT
  schemaname, tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd;
```

### Columns that look like PII
```sql
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (column_name ~* '(email|phone|whatsapp|address|nik|ktp|dob|birth|password|token|secret)'
    OR data_type = 'jsonb')
ORDER BY table_name, column_name;
```

## Findings to flag

### Critical
- Any `public.*` table with `rls_enabled = false`. RLS off = world-readable.
- Any policy with `USING (true)` on a table that has PII columns from the third query (the `Units viewable by everyone` pattern is fine for `units.name`; it's NOT fine for a `tenants.phone` table).
- Any `INSERT`/`UPDATE`/`DELETE` policy whose `qual` or `with_check` references `auth.uid()` but the comparison column is nullable or unindexed (write a slow "spoof check" with `EXISTS` and no index = DoS risk).
- Tables with FOR ALL policies that don't check ownership.
- `service_role` referenced in any `roles` array on a tenant-scoped table (service_role bypasses RLS — should only be in functions, not policies).

### Suspicious
- A table with SELECT policy `USING (true)` and no other restrictions, that also has a column matching PII regex.
- Policies that compare `auth.uid()` to a column on a parent row via `EXISTS (SELECT 1 FROM parent WHERE ...)` — these are correct but slow; flag for index on the join column.
- Anonymous role (`anon`) allowed to write to a table.

### Hygiene
- Tables with policies but RLS not enabled (policies dormant).
- Tables with RLS enabled but zero policies (locks out everyone except service_role).
- Duplicate or overlapping policies on the same table+cmd.

## Output
Print a markdown table per table audited:

```
═══ RLS Audit ═══

| Table              | RLS  | Select        | Insert      | Update      | Delete      | PII cols |
|--------------------|------|---------------|-------------|-------------|-------------|----------|
| buildings          | ✅   | true (ok)     | owner check | owner check | owner check | address  |
| units              | ✅   | true          | parent      | parent      | parent      | —        |
| profiles           | ⚠️   | true          | —           | —           | —           | phone    |
| bookings           | ✅   | tenant/owner  | tenant      | tenant      | —           | —        |
```

Then per-finding sections:

```
🔴 CRITICAL (n)
  - <table.policy>: <issue> → <fix suggestion>

🟡 SUSPICIOUS (n)
  - ...

⚪ HYGIENE (n)
  - ...
```

End with a one-line summary suitable for CI: `RLS_AUDIT critical=N suspicious=M hygiene=K`.

## Important
- Do **not** suggest disabling RLS. Ever. The fix is always tighter policies or service-role-only access via edge functions.
- When recommending a policy fix, write the exact SQL the developer should add as a new migration.
