# Project memory

## Product intent & audience

- "Nosso Encontro": couple's date-planning app (Expo); two-person couple audience plus a single authorized administrator (project owner).
- Core flow: schedule dates (date/time/place), view next/completed dates, rewards with progress, history.
- Admin panel fully built: dashboard, notifications, "Sugestões de locais", "Meus locais" (with photo upload), "Minhas recompensas", "Encontros", settings.
- Admin email notification (Resend) for new appointments is part of the design; currently email sending is unconfigured.

## Brand personality & voice

- Delicate, modern, romantic but not over-decorated; balanced ornamentation.
- pt-BR UI copy; warm friendly tone ("Olá!", "Vamos planejar o próximo encontro?").

## Visual design & UX direction

- Reference image is authoritative design source; reproduce closely, no reinterpretation.
- Palette: #FCEAED, #F8D5DC, #D98296, #8D1F43 (primary wine), #68152F, #FFF9FA, text #30242A.
- Light pink backgrounds, white/pink cards, wine primary buttons, soft gradients, rounded corners, subtle shadows, minimalist icons, small pink decorative edge curves.
- No decorative photography; photos only for admin-registered locations (selection cards during scheduling).
- Home: icon + name + history access top; greeting; completed-dates card; large wine "Próximo encontro" card (with empty state); "Marcar encontro" button; "Suas Recompensas" section with progress-bar reward card; discreet "⚙ Área administrativa" button at bottom.
- Scheduling flow: DATA → HORÁRIO → LOCAL steps with back button, title, step indicator; monthly calendar with past dates disabled; time-slot grid plus custom-time field (validated, saved in same field as predefined slots, shown in summary); "Sugerir outro local" opens a small form (name + optional address/note) and allows booking with the suggestion; bottom navigation bar preserved.
- All new forms/screens follow the established visual pattern; mobile-first layout.

## Decisions, constraints & rationale

- Admin access: login only (no signup); first admin created via Supabase Auth secure config; password show/hide in login.
- Booking creation goes through a secure backend endpoint (Supabase Edge Function) that validates, guards against duplicates, saves the appointment, creates an in-panel notification, and attempts the Resend email. Email failure must not invalidate the appointment; errors logged for retry. Resend API key and admin recipient email stay server-side/config, never frontend; recipient configurable without code changes.
- Scheduling validations: no past dates, date/time required, valid location or suggestion required, duplicate-click protection, confirmation after save.
- Rewards: meta = number of completed dates; progress auto-calculated; status flips to "Desbloqueada" automatically; canceled encounters don't count.
- Notifications area in admin panel: new-booking entries with unread indicator, date/time/place, details, mark-as-read.
- Suggestions: saved to DB, admin can approve/reject; users cannot add them to the official catalog directly.
- Supabase tables: profiles/admin_users, locations, rewards, appointments, location_suggestions, notifications; RLS enforced at DB level. Admin checks must NOT read the admin allowlist table directly in policies — regular users lack SELECT on it, which broke even public reads (appointments list). Fixed by wrapping the admin check in a secure (security-definer) database function and repointing all policies to it; visitor screens load again while admin protection stays DB-enforced.
- Demo mode (no DB config) retained: optional Supabase client, in-memory fallback for dates/locations/rewards, demo notice in admin, no auth attempts; full persistence resumes when config exists.
- Security posture: keep auth requirement references; never store emails, passwords, or keys in memory; secrets only in server-side config.
- Implementation status: typecheck and web build pass. Completed: custom time field, suggestion flow with booking, duplicate protection, past-date block, home admin entry, full admin panel (login, dashboard, notifications, suggestions approve/reject, venue photo upload, reward CRUD, encounter status/details), "Desbloqueada" status, history shows suggested venue names, RLS admin-check function fix.
- Outstanding: create first admin account in Supabase Auth; configure Resend keys (appointments currently save with email "not configured"); run the 14-item test checklist.

## Open questions & assumptions

- Whether DB connection should be permanent or demo mode remains optional long-term (app is for demonstration).
- Timezone/localization for dates/times not yet specified.
- Admin editing/deleting of existing appointments vs. only status changes may need clarification.
- Whether approved suggestions should auto-appear in the official catalog or require admin to recreate them as locations.