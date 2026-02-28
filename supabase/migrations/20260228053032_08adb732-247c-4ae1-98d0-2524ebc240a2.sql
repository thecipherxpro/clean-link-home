-- Fix recursive RLS policy on profiles that causes runtime 500 errors
DROP POLICY IF EXISTS "Providers viewable by authenticated" ON public.profiles;

CREATE POLICY "Providers viewable by authenticated"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = profiles.user_id
      AND ur.role = 'provider'::public.app_role
  )
);