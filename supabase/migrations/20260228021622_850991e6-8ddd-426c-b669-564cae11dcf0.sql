
-- Add gender enum
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other');

-- Add gender column to profiles
ALTER TABLE public.profiles ADD COLUMN gender public.gender_type;

-- Add pet detail columns to addresses
ALTER TABLE public.addresses ADD COLUMN pet_type text;
ALTER TABLE public.addresses ADD COLUMN pet_caged boolean DEFAULT false;

-- Fix handle_new_user trigger to save phone and country
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, first_name, last_name, phone, country)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.raw_user_meta_data->>'phone',
    CASE 
      WHEN NEW.raw_user_meta_data->>'country' IN ('PT', 'CA') 
      THEN (NEW.raw_user_meta_data->>'country')::country_code 
      ELSE NULL 
    END
  );
  
  -- Insert role from metadata
  IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, (NEW.raw_user_meta_data->>'role')::app_role);
  END IF;
  
  -- Create wallet for providers
  IF NEW.raw_user_meta_data->>'role' = 'provider' THEN
    INSERT INTO public.wallets (user_id) VALUES (NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$;
