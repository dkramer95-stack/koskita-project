ALTER TABLE public.transportation_hubs ADD COLUMN IF NOT EXISTS line text;
CREATE INDEX IF NOT EXISTS idx_transportation_hubs_line ON public.transportation_hubs(line);