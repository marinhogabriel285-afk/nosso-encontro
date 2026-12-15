/*
# Protect the Nosso Encontro administrator area

1. New table
- admin_allowlist stores the email address allowed to manage shared app content.
- is_active can disable that administrator without deleting the record.

2. Policy changes
- Public visitors can read active venues and all rewards, and can create scheduled encounters.
- Only the authorized authenticated administrator can create, edit, or remove venues and rewards.
- Only the authorized authenticated administrator can update or remove encounters.
- Anonymous callers cannot edit venues, rewards, or encounter status.

3. Security
- Every table keeps row-level security enabled.
- The administrator check is enforced in database policies using the authenticated email from the session token.
- The allowlist is readable only by the matching authenticated administrator.
- Grants are narrowed so anonymous users receive only the public operations required by the couple experience.
*/

CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.admin_allowlist TO authenticated;
REVOKE ALL ON public.admin_allowlist FROM anon;

DROP POLICY IF EXISTS "Admins can read their allowlist entry" ON public.admin_allowlist;
CREATE POLICY "Admins can read their allowlist entry" ON public.admin_allowlist FOR SELECT TO authenticated USING (lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true);

INSERT INTO public.admin_allowlist (email, is_active)
VALUES ('marinhogabriel285@gmail.com', true)
ON CONFLICT (email) DO UPDATE SET is_active = excluded.is_active;

REVOKE INSERT, UPDATE, DELETE ON public.venues FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.rewards FROM anon;
REVOKE UPDATE, DELETE ON public.encounters FROM anon;

DROP POLICY IF EXISTS "Shared users can read venues" ON public.venues;
CREATE POLICY "Shared users can read venues" ON public.venues FOR SELECT TO anon, authenticated USING (is_active = true OR EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can add venues" ON public.venues;
CREATE POLICY "Shared users can add venues" ON public.venues FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can edit venues" ON public.venues;
CREATE POLICY "Shared users can edit venues" ON public.venues FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove venues" ON public.venues;
CREATE POLICY "Shared users can remove venues" ON public.venues FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Shared users can read rewards" ON public.rewards;
CREATE POLICY "Shared users can read rewards" ON public.rewards FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add rewards" ON public.rewards;
CREATE POLICY "Shared users can add rewards" ON public.rewards FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can edit rewards" ON public.rewards;
CREATE POLICY "Shared users can edit rewards" ON public.rewards FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove rewards" ON public.rewards;
CREATE POLICY "Shared users can remove rewards" ON public.rewards FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));

DROP POLICY IF EXISTS "Shared users can read encounters" ON public.encounters;
CREATE POLICY "Shared users can read encounters" ON public.encounters FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add encounters" ON public.encounters;
CREATE POLICY "Shared users can add encounters" ON public.encounters FOR INSERT TO anon, authenticated WITH CHECK (status = 'scheduled');
DROP POLICY IF EXISTS "Shared users can edit encounters" ON public.encounters;
CREATE POLICY "Shared users can edit encounters" ON public.encounters FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true)) WITH CHECK (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
DROP POLICY IF EXISTS "Shared users can remove encounters" ON public.encounters;
CREATE POLICY "Shared users can remove encounters" ON public.encounters FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.admin_allowlist WHERE lower(email) = lower(auth.jwt() ->> 'email') AND is_active = true));
