/*
# Create Nosso Encontro core data

1. New tables
- venues: active places that can be selected when planning an encounter.
- encounters: the shared schedule, including date, time, venue, and status.
- rewards: progress milestones shown to the couple.

2. Important columns
- Venues store an optional administrator-provided photo URL; no decorative photos are used.
- Encounters store a calendar date, a time, a linked venue, and one of three statuses: scheduled, completed, or cancelled.
- Rewards store their target encounter count and a small icon key used by the app.

3. Security
- All tables use row-level security.
- This first version is intentionally single-tenant and has no sign-in screen, so the shared app can read and manage its own records through anon and authenticated roles.
- Four separate CRUD policies are created per table.
- Data API grants are limited to the operations used by the app.

4. Seed data
- Adds the locations and reward examples visible in the first experience.
- Adds one scheduled encounter and one completed encounter so the home, rewards, and history states are immediately demonstrable.
*/

CREATE TABLE IF NOT EXISTS public.venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.encounters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  encounter_date date NOT NULL,
  encounter_time time NOT NULL,
  venue_id uuid REFERENCES public.venues(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  target_count integer NOT NULL CHECK (target_count > 0),
  icon_key text NOT NULL DEFAULT 'gift',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encounters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.venues TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.encounters TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rewards TO anon, authenticated;

DROP POLICY IF EXISTS "Shared users can read venues" ON public.venues;
CREATE POLICY "Shared users can read venues" ON public.venues FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add venues" ON public.venues;
CREATE POLICY "Shared users can add venues" ON public.venues FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can edit venues" ON public.venues;
CREATE POLICY "Shared users can edit venues" ON public.venues FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can remove venues" ON public.venues;
CREATE POLICY "Shared users can remove venues" ON public.venues FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Shared users can read encounters" ON public.encounters;
CREATE POLICY "Shared users can read encounters" ON public.encounters FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add encounters" ON public.encounters;
CREATE POLICY "Shared users can add encounters" ON public.encounters FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can edit encounters" ON public.encounters;
CREATE POLICY "Shared users can edit encounters" ON public.encounters FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can remove encounters" ON public.encounters;
CREATE POLICY "Shared users can remove encounters" ON public.encounters FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Shared users can read rewards" ON public.rewards;
CREATE POLICY "Shared users can read rewards" ON public.rewards FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add rewards" ON public.rewards;
CREATE POLICY "Shared users can add rewards" ON public.rewards FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can edit rewards" ON public.rewards;
CREATE POLICY "Shared users can edit rewards" ON public.rewards FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can remove rewards" ON public.rewards;
CREATE POLICY "Shared users can remove rewards" ON public.rewards FOR DELETE TO anon, authenticated USING (true);

INSERT INTO public.venues (id, name, description, image_url)
VALUES
  ('2f1c9e2c-7e65-4bb9-a6ac-3e859a7db101', 'Shopping Estação', 'Um passeio gostoso para descobrir algo novo juntos.', NULL),
  ('2f1c9e2c-7e65-4bb9-a6ac-3e859a7db102', 'Cinema Kinoplex', 'Filme, pipoca e uma noite só de vocês.', NULL),
  ('2f1c9e2c-7e65-4bb9-a6ac-3e859a7db103', 'Parque Mãe Bonifácia', 'Ar livre para caminhar sem pressa.', NULL),
  ('2f1c9e2c-7e65-4bb9-a6ac-3e859a7db104', 'Restaurante Sabor & Arte', 'Uma mesa especial para celebrar o encontro.', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.rewards (id, name, description, target_count, icon_key)
VALUES
  ('4f6a00e5-2a4b-4b1d-9415-9e9e4a2a8101', 'Buquê de flores', 'Complete 2 encontros para desbloquear essa recompensa!', 2, 'gift'),
  ('4f6a00e5-2a4b-4b1d-9415-9e9e4a2a8102', 'Jantar especial', 'Complete 4 encontros para desbloquear essa recompensa.', 4, 'star'),
  ('4f6a00e5-2a4b-4b1d-9415-9e9e4a2a8103', 'Viagem juntos', 'Complete 6 encontros para desbloquear essa recompensa.', 6, 'diamond')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.encounters (id, encounter_date, encounter_time, venue_id, status)
VALUES
  ('6b8c3d89-bf24-4ae6-bf2b-5a0d0abca201', '2026-12-22', '20:00', '2f1c9e2c-7e65-4bb9-a6ac-3e859a7db102', 'scheduled'),
  ('6b8c3d89-bf24-4ae6-bf2b-5a0d0abca202', '2026-12-12', '18:00', '2f1c9e2c-7e65-4bb9-a6ac-3e859a7db101', 'completed')
ON CONFLICT (id) DO NOTHING;