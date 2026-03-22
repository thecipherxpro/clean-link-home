ALTER TABLE public.profiles ADD COLUMN cleaning_types text[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN languages_spoken text[] DEFAULT '{}';