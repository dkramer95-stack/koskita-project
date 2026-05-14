-- 1. Per-unit waitlist
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS unit_id uuid;
CREATE INDEX IF NOT EXISTS idx_waitlist_unit ON public.waitlist(unit_id);
CREATE INDEX IF NOT EXISTS idx_waitlist_building ON public.waitlist(building_id);

-- Prevent duplicate per-unit entries
CREATE UNIQUE INDEX IF NOT EXISTS uniq_waitlist_unit_tenant
  ON public.waitlist(unit_id, tenant_id) WHERE unit_id IS NOT NULL;

-- 2. Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- No INSERT policy: only the SECURITY DEFINER trigger writes notifications.

-- 3. Trigger: when unit becomes available, notify waitlist
CREATE OR REPLACE FUNCTION public.notify_unit_available()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_building_name text;
BEGIN
  IF NEW.status = 'available' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    SELECT b.name INTO v_building_name
    FROM public.buildings b WHERE b.id = NEW.building_id;

    -- Notify everyone waitlisted for this unit OR the parent building
    INSERT INTO public.notifications (user_id, type, title, body, link)
    SELECT DISTINCT w.tenant_id,
      'unit_available',
      'Unit tersedia!',
      COALESCE(NEW.name, 'A unit') || ' di ' || COALESCE(v_building_name, '') || ' sekarang tersedia.',
      '/unit/' || NEW.id::text
    FROM public.waitlist w
    WHERE w.unit_id = NEW.id
       OR (w.unit_id IS NULL AND w.building_id = NEW.building_id);

    -- Clear queued entries for this unit (building-level waitlist stays)
    DELETE FROM public.waitlist WHERE unit_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_unit_available ON public.units;
CREATE TRIGGER trg_notify_unit_available
  AFTER UPDATE OF status ON public.units
  FOR EACH ROW EXECUTE FUNCTION public.notify_unit_available();

-- 4. Realtime
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;