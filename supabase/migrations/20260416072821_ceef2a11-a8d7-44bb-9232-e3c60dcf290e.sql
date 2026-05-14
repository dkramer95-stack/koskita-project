
-- Drop the overly broad SELECT policy
DROP POLICY IF EXISTS "Property photos are publicly accessible" ON storage.objects;

-- More specific: allow reading objects in property-photos bucket but require a specific path
CREATE POLICY "Property photos are publicly readable"
ON storage.objects FOR SELECT
USING (bucket_id = 'property-photos' AND (storage.foldername(name))[1] IS NOT NULL);
