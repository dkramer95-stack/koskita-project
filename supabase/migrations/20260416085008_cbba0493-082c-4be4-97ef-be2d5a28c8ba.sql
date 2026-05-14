
-- Drop the overly permissive update policy
DROP POLICY "Owners can update booking status" ON public.bookings;

-- Revoke default UPDATE on all columns, then grant only status
REVOKE UPDATE ON public.bookings FROM authenticated;
GRANT UPDATE (status) ON public.bookings TO authenticated;

-- Re-create the policy scoped to owner
CREATE POLICY "Owners can update booking status only"
ON public.bookings
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);
