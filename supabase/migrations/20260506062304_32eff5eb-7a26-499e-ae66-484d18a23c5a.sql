CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  building_id uuid NOT NULL,
  tenant_id uuid NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (building_id, tenant_id)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews viewable by everyone" ON public.reviews FOR SELECT USING (true);

CREATE POLICY "Tenants can insert own review with booking" ON public.reviews
FOR INSERT WITH CHECK (
  auth.uid() = tenant_id
  AND EXISTS (
    SELECT 1 FROM public.bookings b
    JOIN public.units u ON u.id = b.unit_id
    WHERE b.tenant_id = auth.uid() AND u.building_id = reviews.building_id
  )
);

CREATE POLICY "Tenants update own review" ON public.reviews
FOR UPDATE USING (auth.uid() = tenant_id) WITH CHECK (auth.uid() = tenant_id);

CREATE POLICY "Tenants delete own review" ON public.reviews
FOR DELETE USING (auth.uid() = tenant_id);

CREATE INDEX idx_reviews_building ON public.reviews(building_id);

CREATE TRIGGER update_reviews_updated_at
BEFORE UPDATE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();