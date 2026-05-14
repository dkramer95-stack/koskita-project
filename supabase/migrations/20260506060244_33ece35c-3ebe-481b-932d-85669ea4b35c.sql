-- 1. Add neighborhood column
ALTER TABLE public.buildings ADD COLUMN IF NOT EXISTS neighborhood text;

CREATE INDEX IF NOT EXISTS idx_buildings_neighborhood ON public.buildings(neighborhood);

-- 2. Backfill from address
UPDATE public.buildings
SET neighborhood = CASE
  WHEN address ILIKE '%Kelapa Gading%' THEN 'Kelapa Gading'
  WHEN address ILIKE '%Manggarai%' THEN 'Manggarai'
  WHEN address ILIKE '%Sudirman%' THEN 'Sudirman'
  WHEN address ILIKE '%Depok%' THEN 'Depok'
  WHEN address ILIKE '%Tebet%' THEN 'Tebet'
  WHEN address ILIKE '%Kemang%' THEN 'Kemang'
  ELSE neighborhood
END
WHERE neighborhood IS NULL;

-- 3. Aggregation function
CREATE OR REPLACE FUNCTION public.get_area_counts()
RETURNS TABLE(area text, count bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT b.neighborhood AS area, COUNT(u.id)::bigint AS count
  FROM public.buildings b
  LEFT JOIN public.units u ON u.building_id = b.id
  WHERE b.neighborhood IS NOT NULL
  GROUP BY b.neighborhood;
$$;

GRANT EXECUTE ON FUNCTION public.get_area_counts() TO anon, authenticated;