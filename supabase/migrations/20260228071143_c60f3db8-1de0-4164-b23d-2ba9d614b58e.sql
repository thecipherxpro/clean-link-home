
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS transport text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ok_with_pets boolean DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS years_experience integer;

INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Public avatar read" ON storage.objects FOR SELECT TO public
USING (bucket_id = 'avatars');
