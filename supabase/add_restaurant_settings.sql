ALTER TABLE public.system_settings 
ADD COLUMN IF NOT EXISTS restaurant_registration_enabled BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS restaurant_registration_token TEXT DEFAULT 'registro-restaurante-traigo';
