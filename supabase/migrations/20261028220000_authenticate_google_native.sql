-- ==============================================================================
-- FUNCIÓN RPC PARA AUTENTICACIÓN NATIVA DE GOOGLE EN ANDROID/CAPACITOR
-- Permite iniciar sesión o registrar automáticamente la cuenta de Google
-- seleccionada en el selector nativo del dispositivo sin depender de navegador web.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.authenticate_google_native(
  p_email TEXT,
  p_full_name TEXT DEFAULT NULL,
  p_temp_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  clean_email TEXT := lower(trim(COALESCE(p_email, '')));
  clean_full_name TEXT := trim(COALESCE(p_full_name, ''));
  v_user_id UUID;
  v_old_hash TEXT;
  v_is_new BOOLEAN := false;
  v_local_part TEXT;
BEGIN
  IF clean_email = '' OR p_temp_password IS NULL OR length(p_temp_password) < 8 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Credenciales de Google inválidas.');
  END IF;

  IF clean_full_name = '' THEN
    v_local_part := split_part(clean_email, '@', 1);
    v_local_part := regexp_replace(v_local_part, '[._0-9-]+', ' ', 'g');
    v_local_part := trim(initcap(v_local_part));
    IF length(v_local_part) >= 3 THEN
      clean_full_name := v_local_part;
    ELSE
      clean_full_name := 'Usuario';
    END IF;
  END IF;

  -- Buscar si el usuario ya existe en auth.users
  SELECT id, encrypted_password
  INTO v_user_id, v_old_hash
  FROM auth.users
  WHERE lower(email) = clean_email
  LIMIT 1;

  IF v_user_id IS NULL THEN
    v_is_new := true;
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
      clean_email,
      extensions.crypt(p_temp_password, extensions.gen_salt('bf')),
      now(),
      '{"provider":"google","providers":["google","email"]}'::jsonb,
      jsonb_build_object(
        'full_name', clean_full_name,
        'email', clean_email,
        'role', 'cliente'
      ),
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    INSERT INTO public.profiles (
      id,
      email,
      full_name,
      phone,
      role,
      is_available,
      created_at,
      updated_at
    )
    VALUES (
      v_user_id,
      clean_email,
      clean_full_name,
      '',
      'cliente',
      true,
      now(),
      now()
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
      updated_at = now();
  ELSE
    -- Usuario existente: habilitar el token temporal conservando su hash original si existía
    UPDATE auth.users
    SET
      encrypted_password = extensions.crypt(p_temp_password, extensions.gen_salt('bf')),
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      confirmation_token = COALESCE(confirmation_token, ''),
      recovery_token = COALESCE(recovery_token, ''),
      email_change_token_new = COALESCE(email_change_token_new, ''),
      email_change = COALESCE(email_change, ''),
      raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) ||
        CASE
          WHEN v_old_hash IS NOT NULL AND v_old_hash <> '' AND (raw_app_meta_data->>'saved_pw_hash') IS NULL
          THEN jsonb_build_object('saved_pw_hash', v_old_hash)
          ELSE '{}'::jsonb
        END,
      updated_at = now()
    WHERE id = v_user_id;

    -- Asegurar que exista registro en public.profiles
    INSERT INTO public.profiles (
      id,
      email,
      full_name,
      phone,
      role,
      is_available,
      created_at,
      updated_at
    )
    VALUES (
      v_user_id,
      clean_email,
      clean_full_name,
      '',
      'cliente',
      true,
      now(),
      now()
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'is_new', v_is_new,
    'error', null
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_google_native_password(
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_saved_hash TEXT;
BEGIN
  SELECT raw_app_meta_data->>'saved_pw_hash'
  INTO v_saved_hash
  FROM auth.users
  WHERE id = p_user_id;

  IF v_saved_hash IS NOT NULL AND v_saved_hash <> '' THEN
    UPDATE auth.users
    SET
      encrypted_password = v_saved_hash,
      raw_app_meta_data = raw_app_meta_data - 'saved_pw_hash',
      updated_at = now()
    WHERE id = p_user_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.authenticate_google_native(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.restore_google_native_password(UUID) TO anon, authenticated, service_role;
