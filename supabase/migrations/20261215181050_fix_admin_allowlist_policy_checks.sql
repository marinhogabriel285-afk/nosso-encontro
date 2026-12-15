/*
# Fix admin checks so the couple's screens load again

1. Problem
- Table policies asked directly: "is the visitor's email in admin_allowlist?".
- Visitors have no permission to read admin_allowlist, so the check itself
  failed with "permission denied" and even reading encounters/venues broke.

2. Fix
- New secure function is_admin() that performs the allowlist check with
  elevated (definer) rights, so the check no longer needs visitors to read
  the allowlist table themselves.
- All affected policies now call is_admin() instead of querying the table.

3. Security
- is_admin() reads only the caller's own JWT email; it exposes nothing else.
- Execute granted to anon and authenticated (both roles evaluate policies).
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_allowlist
    WHERE lower(admin_allowlist.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND admin_allowlist.is_active = true
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

DROP POLICY IF EXISTS "Admins can read settings" ON public.admin_settings;
CREATE POLICY "Admins can read settings" ON public.admin_settings FOR SELECT TO anon, authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can insert settings" ON public.admin_settings;
CREATE POLICY "Admins can insert settings" ON public.admin_settings FOR INSERT TO anon, authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update settings" ON public.admin_settings;
CREATE POLICY "Admins can update settings" ON public.admin_settings FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete settings" ON public.admin_settings;
CREATE POLICY "Admins can delete settings" ON public.admin_settings FOR DELETE TO anon, authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Shared users can add encounters" ON public.encounters;
CREATE POLICY "Shared users can add encounters" ON public.encounters FOR INSERT TO anon, authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can edit encounters" ON public.encounters;
CREATE POLICY "Shared users can edit encounters" ON public.encounters FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can remove encounters" ON public.encounters;
CREATE POLICY "Shared users can remove encounters" ON public.encounters FOR DELETE TO anon, authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can read location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can read location suggestions" ON public.location_suggestions FOR SELECT TO anon, authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can update location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can update location suggestions" ON public.location_suggestions FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete location suggestions" ON public.location_suggestions;
CREATE POLICY "Admins can delete location suggestions" ON public.location_suggestions FOR DELETE TO anon, authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can read notifications" ON public.notifications;
CREATE POLICY "Admins can read notifications" ON public.notifications FOR SELECT TO anon, authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins can insert notifications" ON public.notifications;
CREATE POLICY "Admins can insert notifications" ON public.notifications FOR INSERT TO anon, authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update notifications" ON public.notifications;
CREATE POLICY "Admins can update notifications" ON public.notifications FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete notifications" ON public.notifications;
CREATE POLICY "Admins can delete notifications" ON public.notifications FOR DELETE TO anon, authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Shared users can add rewards" ON public.rewards;
CREATE POLICY "Shared users can add rewards" ON public.rewards FOR INSERT TO anon, authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can edit rewards" ON public.rewards;
CREATE POLICY "Shared users can edit rewards" ON public.rewards FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can remove rewards" ON public.rewards;
CREATE POLICY "Shared users can remove rewards" ON public.rewards FOR DELETE TO anon, authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Shared users can read venues" ON public.venues;
CREATE POLICY "Shared users can read venues" ON public.venues FOR SELECT TO anon, authenticated USING ((is_active = true) OR public.is_admin());
DROP POLICY IF EXISTS "Shared users can add venues" ON public.venues;
CREATE POLICY "Shared users can add venues" ON public.venues FOR INSERT TO anon, authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can edit venues" ON public.venues;
CREATE POLICY "Shared users can edit venues" ON public.venues FOR UPDATE TO anon, authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Shared users can remove venues" ON public.venues;
CREATE POLICY "Shared users can remove venues" ON public.venues FOR DELETE TO anon, authenticated USING (public.is_admin());
