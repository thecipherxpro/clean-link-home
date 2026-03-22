CREATE POLICY "Anyone can view user roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (true);