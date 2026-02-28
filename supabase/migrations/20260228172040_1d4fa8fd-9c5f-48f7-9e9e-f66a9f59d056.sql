-- Fix: The existing policy queries user_roles directly, but user_roles RLS 
-- blocks customers from seeing provider roles. Use has_role() security definer instead.

DROP POLICY IF EXISTS "Providers viewable by authenticated" ON public.profiles;

CREATE POLICY "Providers viewable by authenticated"
ON public.profiles
FOR SELECT
USING (
  has_role(profiles.user_id, 'provider'::app_role)
);