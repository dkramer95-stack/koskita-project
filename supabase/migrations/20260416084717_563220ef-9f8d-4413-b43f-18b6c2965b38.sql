
-- Drop the overly permissive SELECT policy
DROP POLICY "Profiles viewable by everyone" ON public.profiles;

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Owners can view tenant profiles (for bookings/waitlist context)
CREATE POLICY "Owners can view tenant profiles"
ON public.profiles
FOR SELECT
USING (
  public.has_role(auth.uid(), 'owner'::app_role)
  AND user_id IN (
    SELECT b.tenant_id FROM public.bookings b WHERE b.owner_id = auth.uid()
    UNION
    SELECT w.tenant_id FROM public.waitlist w
      JOIN public.buildings bld ON bld.id = w.building_id
      WHERE bld.owner_id = auth.uid()
  )
);
