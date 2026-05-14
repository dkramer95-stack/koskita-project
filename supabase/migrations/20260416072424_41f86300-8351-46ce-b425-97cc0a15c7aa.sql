
-- Drop the FK constraint on buildings.owner_id
ALTER TABLE public.buildings DROP CONSTRAINT IF EXISTS buildings_owner_id_fkey;
