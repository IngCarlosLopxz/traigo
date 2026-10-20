UPDATE auth.users
SET 
  confirmation_token = '',
  email_change = '',
  email_change_token_new = '',
  email_change_token_current = '',
  recovery_token = '',
  reauthentication_token = '',
  phone_change = '',
  phone_change_token = '',
  encrypted_password = crypt('admin123', gen_salt('bf', 10)),
  email_confirmed_at = now(),
  updated_at = now()
WHERE email = 'admin@traigo.app';

UPDATE auth.identities
SET 
  provider_id = user_id::text,
  identity_data = json_build_object(
    'sub', user_id::text,
    'email', 'admin@traigo.app',
    'email_verified', true,
    'phone_verified', false
  ),
  updated_at = now()
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'admin@traigo.app');

-- Asegurar columna email en public.profiles y asignar rol administrador
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;

UPDATE public.profiles
SET 
  role = 'administrador',
  email = 'admin@traigo.app',
  full_name = 'Administrador Traigo',
  phone = COALESCE(phone, '3001234567')
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@traigo.app');
