DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public Access banners'
  ) THEN
    DROP POLICY "Public Access banners" ON storage.objects;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public Access avatars'
  ) THEN
    DROP POLICY "Public Access avatars" ON storage.objects;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public Access job-photos'
  ) THEN
    DROP POLICY "Public Access job-photos" ON storage.objects;
  END IF;
END $$;

CREATE POLICY "Public read avatars by path"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'avatars' AND name IS NOT NULL);

CREATE POLICY "Public read job photos by path"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'job-photos' AND name IS NOT NULL);

CREATE POLICY "Public read banners by path"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'banners' AND name IS NOT NULL);