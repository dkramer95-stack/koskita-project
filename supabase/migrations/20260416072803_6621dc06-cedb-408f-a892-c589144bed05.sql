
-- Create storage bucket for property photos
INSERT INTO storage.buckets (id, name, public) VALUES ('property-photos', 'property-photos', true);

-- Public read access
CREATE POLICY "Property photos are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'property-photos');

-- Authenticated users can upload to their own folder
CREATE POLICY "Owners can upload property photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Owners can update their own photos
CREATE POLICY "Owners can update own property photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Owners can delete their own photos
CREATE POLICY "Owners can delete own property photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
