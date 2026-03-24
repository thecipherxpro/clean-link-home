
CREATE TABLE public.cta_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  title_pt text,
  image_url text NOT NULL,
  image_alt text,
  button_text text NOT NULL,
  button_text_pt text,
  button_link text NOT NULL DEFAULT '#',
  bg_color text NOT NULL DEFAULT '#8AD79B',
  text_color text NOT NULL DEFAULT '#000000',
  button_bg_color text NOT NULL DEFAULT '#F1F1F1',
  button_text_color text NOT NULL DEFAULT '#000000',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cta_banners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads active banners" ON public.cta_banners
  FOR SELECT TO authenticated USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert banners" ON public.cta_banners
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update banners" ON public.cta_banners
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete banners" ON public.cta_banners
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Create banners storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('banners', 'banners', true);

CREATE POLICY "Anyone reads banner images" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'banners');

CREATE POLICY "Admins upload banner images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'banners' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update banner images" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'banners' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete banner images" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'banners' AND has_role(auth.uid(), 'admin'));
