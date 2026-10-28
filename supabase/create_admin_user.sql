-- ==============================================================================
-- CREAR USUARIO ADMINISTRADOR DIRECTO EN LA BASE DE DATOS SUPABASE
-- Ejecuta este script en Supabase > SQL Editor
-- ==============================================================================

-- 1. Habilitar extensión pgcrypto para encriptar contraseñas
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Crear el usuario en auth.users con correo 'admin@traigo.app' y contraseña '1'
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Verificar si el usuario ya existe en auth.users
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@traigo.app';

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
      crypt('1', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Administrador Central","phone":"+573001234567","role":"administrador"}',
      now(),
      now(),
      '',
      '',
      '',
      ''
    );
  ELSE
    -- Si ya existía, actualizar contraseña a '1' y confirmar correo
    UPDATE auth.users
    SET 
      encrypted_password = crypt('1', gen_salt('bf')),
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      raw_user_meta_data = jsonb_set(COALESCE(raw_user_meta_data, '{}'::jsonb), '{role}', '"administrador"')
    WHERE id = v_user_id;
  END IF;

  -- 3. Crear o actualizar el perfil en public.profiles con rol 'administrador'
  INSERT INTO public.profiles (
    id,
    full_name,
    phone,
    role,
    is_available
  )
  VALUES (
    v_user_id,
    'Administrador Central',
    '+57 300 123 4567',
    'administrador',
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'administrador',
    full_name = 'Administrador Central',
    is_available = true;

  RAISE NOTICE 'Usuario Administrador creado exitosamente con ID: %', v_user_id;
END $$;
