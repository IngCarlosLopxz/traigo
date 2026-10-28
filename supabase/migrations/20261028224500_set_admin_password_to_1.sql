-- ==============================================================================
-- ACTUALIZAR CONTRASEÑA DEL ADMINISTRADOR A '1' EN SUPABASE AUTH
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- 1. Buscar usuario admin@traigo.app en auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = 'admin@traigo.app' LIMIT 1;

  IF v_user_id IS NULL THEN
    v_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    )
    VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'admin@traigo.app',
      extensions.crypt('1', extensions.gen_salt('bf', 10)),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Administrador Traigo","phone":"3001234567","role":"administrador"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );
  ELSE
    UPDATE auth.users
    SET
      encrypted_password = extensions.crypt('1', extensions.gen_salt('bf', 10)),
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      confirmation_token = COALESCE(confirmation_token, ''),
      recovery_token = COALESCE(recovery_token, ''),
      email_change_token_new = COALESCE(email_change_token_new, ''),
      email_change = COALESCE(email_change, ''),
      raw_user_meta_data = jsonb_set(COALESCE(raw_user_meta_data, '{}'::jsonb), '{role}', '"administrador"'),
      updated_at = now()
    WHERE id = v_user_id;
  END IF;

  -- 2. Asegurar perfil de administrador en public.profiles
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    id_number,
    role,
    is_available,
    created_at,
    updated_at
  )
  VALUES (
    v_user_id,
    'admin@traigo.app',
    'Administrador Traigo',
    '3001234567',
    '1000000000',
    'administrador',
    true,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'administrador',
    email = 'admin@traigo.app',
    full_name = COALESCE(NULLIF(public.profiles.full_name, ''), 'Administrador Traigo'),
    phone = COALESCE(NULLIF(public.profiles.phone, ''), '3001234567'),
    id_number = COALESCE(NULLIF(public.profiles.id_number, ''), '1000000000'),
    is_available = true,
    updated_at = now();

  -- 3. Actualizar también cualquier otro usuario que tenga rol 'administrador' en public.profiles
  UPDATE auth.users
  SET
    encrypted_password = extensions.crypt('1', extensions.gen_salt('bf', 10)),
    email_confirmed_at = COALESCE(email_confirmed_at, now()),
    confirmation_token = COALESCE(confirmation_token, ''),
    recovery_token = COALESCE(recovery_token, ''),
    email_change_token_new = COALESCE(email_change_token_new, ''),
    email_change = COALESCE(email_change, ''),
    updated_at = now()
  WHERE id IN (
    SELECT id FROM public.profiles WHERE role = 'administrador'
  );
END $$;
