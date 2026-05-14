-- 1. Harden handle_new_user trigger: never trust client-supplied role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, phone, preferred_language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'id'
  );
  -- SECURITY: Always default to 'tenant'. Role elevation must go through a privileged flow.
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'tenant'::app_role);
  RETURN NEW;
END;
$function$;

-- Ensure the trigger is attached (recreate to be safe)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Server-side booking creation RPC
CREATE OR REPLACE FUNCTION public.create_booking(
  p_unit_id uuid,
  p_move_in_date date,
  p_duration_months int
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tenant_id uuid := auth.uid();
  v_owner_id uuid;
  v_price bigint;
  v_deposit bigint;
  v_utilities bigint;
  v_total bigint;
  v_status unit_status;
  v_booking_id uuid;
BEGIN
  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_duration_months < 1 OR p_duration_months > 24 THEN
    RAISE EXCEPTION 'Invalid duration';
  END IF;

  IF p_move_in_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Move-in date must be in the future';
  END IF;

  SELECT u.price_monthly, COALESCE(u.deposit, 0), COALESCE(u.utilities, 0), u.status, b.owner_id
  INTO v_price, v_deposit, v_utilities, v_status, v_owner_id
  FROM public.units u
  JOIN public.buildings b ON b.id = u.building_id
  WHERE u.id = p_unit_id;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Unit not found';
  END IF;

  IF v_status <> 'available' THEN
    RAISE EXCEPTION 'Unit is not available';
  END IF;

  v_total := (v_price * p_duration_months) + v_deposit + (v_utilities * p_duration_months);

  INSERT INTO public.bookings (
    unit_id, tenant_id, owner_id, move_in_date, duration_months, total_amount
  ) VALUES (
    p_unit_id, v_tenant_id, v_owner_id, p_move_in_date, p_duration_months, v_total
  )
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking(uuid, date, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, date, int) TO authenticated;

-- Remove direct tenant INSERT on bookings — must use RPC
DROP POLICY IF EXISTS "Tenants can create bookings" ON public.bookings;

-- 3. Strengthen buildings UPDATE/DELETE policies with owner role check
DROP POLICY IF EXISTS "Owners can delete own buildings" ON public.buildings;
CREATE POLICY "Owners can delete own buildings"
ON public.buildings FOR DELETE
TO authenticated
USING (auth.uid() = owner_id AND public.has_role(auth.uid(), 'owner'::app_role));

DROP POLICY IF EXISTS "Owners can update own buildings" ON public.buildings;
CREATE POLICY "Owners can update own buildings"
ON public.buildings FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id AND public.has_role(auth.uid(), 'owner'::app_role))
WITH CHECK (auth.uid() = owner_id AND public.has_role(auth.uid(), 'owner'::app_role));

-- 4. Restrict user_roles SELECT to authenticated role
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);