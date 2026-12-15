/*
# Complete Nosso Encontro operations

1. New tables
- location_suggestions stores places suggested by the couple, their optional address or note, review status, and the official venue created after approval.
- notifications stores new appointment alerts for the administrator, including read state and the related appointment.
- admin_settings stores the configurable notification recipient email without requiring a code change.

2. Modified tables
- venues gains an optional address and Storage path for the administrator-provided location photo.
- encounters gains an optional location suggestion, an idempotency request key, and email delivery status fields.

3. Security
- Public users can read active venues and rewards, and can submit pending location suggestions.
- Public users cannot change official venues, rewards, appointments, notifications, or reviewed suggestions.
- Only the authorized administrator can manage venues, rewards, appointments, suggestions, notifications, and email settings.
- RLS is enabled on every new table and four separate CRUD policies are defined where applicable.
- The location-photos bucket is public for reading only; uploads, replacements, and deletes require the authorized administrator.
- A SECURITY DEFINER function approves or rejects suggestions after checking the authenticated administrator.
- The service role receives only the privileges required by the appointment notification function.

4. Notes
- Appointment creation is handled by a server function so notifications and email delivery status are recorded independently from the user interface.
- Existing records are preserved and all schema changes are additive.
*/

CREATE TABLE IF NOT EXISTS public.location_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
  details text NOT NULL DEFAULT '' CHECK (length(details) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  venue_id uuid REFERENCES public.venues(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'new_appointment',
  title text NOT NULL,
  body text NOT NULL,
  encounter_id uuid REFERENCES public.encounters(id) ON DELETE CASCADE,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_settings (
  id text PRIMARY KEY,
  notification_email text NOT NULL CHECK (position('@' in notification_email) > 1),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'venues' AND column_name = 'address') THEN
    ALTER TABLE public.venues ADD COLUMN address text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'venues' AND column_name = 'image_path') THEN
    ALTER TABLE public.venues ADD COLUMN image_path text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'encounters' AND column_name = 'suggestion_id') THEN
    ALTER TABLE public.encounters ADD COLUMN suggestion_id uuid REFERENCES public.location_suggestions(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'encounters' AND column_name = 'request_key') THEN
    ALTER TABLE public.encounters ADD COLUMN request_key uuid;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'encounters' AND column_name = 'email_status') THEN
    ALTER TABLE public.encounters ADD COLUMN email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending', 'sent', 'failed', 'not_configured'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'encounters' AND column_name = 'email_error') THEN
    ALTER TABLE public.encounters ADD COLUMN email_error text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'encounters' AND column_name = 'email_sent_at') THEN
    ALTER TABLE public.encounters ADD COLUMN email_sent_at timestamptz;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS encounters_request_key_idx ON public.encounters(request_key) WHERE request_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_unread_idx ON public.notifications(is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS location_suggestions_status_idx ON public.location_suggestions(status, created_at DESC);

INSERT INTO public.admin_settings (id, notification_email)
VALUES ('main', 'marinhogabriel285@gmail.com')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.location_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.location_suggestions TO anon, authenticated;
GRANT INSERT ON public.location_suggestions TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.location_suggestions TO authenticated;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT ON public.admin_settings TO authenticated;
GRANT UPDATE (notification_email, updated_at) ON public.admin_settings TO authenticated;
GRANT SELECT ON public.venues TO anon, authenticated;
GRANT SELECT ON public.rewards TO anon, authenticated;
GRANT SELECT ON public.encounters TO anon, authenticated;
GRANT UPDATE, DELETE ON public.encounters TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.venues TO authenticated;
GRANT DELETE ON public.venues TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rewards TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.venues TO service_role;
GRANT SELECT ON public.rewards TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.encounters TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO service_role;
GRANT SELECT, UPDATE ON public.location_suggestions TO service_role;
GRANT SELECT ON public.admin_settings TO service_role;

DROP POLICY IF EXISTS "Public can submit location suggestions" ON public.location_suggestions;
CREATE POLICY "Public can submit location suggestions" ON public.location_suggestions FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending' AND venue_id IS NULL AND reviewed_at IS NULL);
DROP POLICY IF EXISTS "Admins can read location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can read location suggestions" ON public.location_suggestions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can update location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can update location suggestions" ON public.location_suggestions FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can delete location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can delete location suggestions" ON public.location_suggestions FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Admins can read notifications" ON public.notifications;
CREATE POLICY "Admins can read notifications" ON public.notifications FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can update notifications" ON public.notifications;
CREATE POLICY "Admins can update notifications" ON public.notifications FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can insert notifications" ON public.notifications;
CREATE POLICY "Admins can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can delete notifications" ON public.notifications;
CREATE POLICY "Admins can delete notifications" ON public.notifications FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Admins can read settings" ON public.admin_settings;
CREATE POLICY "Admins can read settings" ON public.admin_settings FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can update settings" ON public.admin_settings;
CREATE POLICY "Admins can update settings" ON public.admin_settings FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can insert settings" ON public.admin_settings;
CREATE POLICY "Admins can insert settings" ON public.admin_settings FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can delete settings" ON public.admin_settings;
CREATE POLICY "Admins can delete settings" ON public.admin_settings FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Shared users can read encounters" ON public.encounters;
CREATE POLICY "Shared users can read encounters" ON public.encounters FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add encounters" ON public.encounters;
CREATE POLICY "Shared users can add encounters" ON public.encounters FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can edit encounters" ON public.encounters;
CREATE POLICY "Shared users can edit encounters" ON public.encounters FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove encounters" ON public.encounters;
CREATE POLICY "Shared users can remove encounters" ON public.encounters FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Shared users can add venues" ON public.venues;
CREATE POLICY "Shared users can add venues" ON public.venues FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can edit venues" ON public.venues;
CREATE POLICY "Shared users can edit venues" ON public.venues FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove venues" ON public.venues;
CREATE POLICY "Shared users can remove venues" ON public.venues FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Shared users can add rewards" ON public.rewards;
CREATE POLICY "Shared users can add rewards" ON public.rewards FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can edit rewards" ON public.rewards;
CREATE POLICY "Shared users can edit rewards" ON public.rewards FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove rewards" ON public.rewards;
CREATE POLICY "Shared users can remove rewards" ON public.rewards FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

INSERT INTO storage.buckets (id, name, public)
VALUES ('location-photos', 'location-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can view location photos" ON storage.objects;
CREATE POLICY "Public can view location photos" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'location-photos');
DROP POLICY IF EXISTS "Admins can upload location photos" ON storage.objects;
CREATE POLICY "Admins can upload location photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'location-photos' AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can update location photos" ON storage.objects;
CREATE POLICY "Admins can update location photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'location-photos' AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (bucket_id = 'location-photos' AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Admins can delete location photos" ON storage.objects;
CREATE POLICY "Admins can delete location photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'location-photos' AND EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

CREATE OR REPLACE FUNCTION public.review_location_suggestion(p_suggestion_id uuid, p_action text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_suggestion public.location_suggestions%ROWTYPE;
  v_venue_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_action NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid review action';
  END IF;
  SELECT * INTO v_suggestion FROM public.location_suggestions WHERE id = p_suggestion_id FOR UPDATE;
  IF NOT FOUND OR v_suggestion.status <> 'pending' THEN
    RAISE EXCEPTION 'Suggestion is not pending';
  END IF;
  IF p_action = 'approve' THEN
    INSERT INTO public.venues (name, description, address)
    VALUES (v_suggestion.name, v_suggestion.details, '')
    RETURNING id INTO v_venue_id;
    UPDATE public.location_suggestions SET status = 'approved', venue_id = v_venue_id, reviewed_at = now() WHERE id = p_suggestion_id;
  ELSE
    UPDATE public.location_suggestions SET status = 'rejected', reviewed_at = now() WHERE id = p_suggestion_id;
  END IF;
  RETURN v_venue_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.review_location_suggestion(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_location_suggestion(uuid, text) TO authenticated;
