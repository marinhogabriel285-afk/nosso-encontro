/*
# Tighten administrator allowlist grants

1. Security change
- The admin_allowlist table remains readable only by the matching authenticated administrator.
- Authenticated clients no longer receive INSERT, UPDATE, or DELETE table privileges on the allowlist.
- The allowlist can therefore only be changed through a controlled database migration.
*/

REVOKE INSERT, UPDATE, DELETE ON public.admin_allowlist FROM authenticated;
