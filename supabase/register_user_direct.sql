-- ==============================================================================
-- FUNCIÓN RPC PARA REGISTRO DIRECTO Y SEGURO DE USUARIOS EN SUPABASE
-- Con validación estricta de nombre (solo letras y espacios) y correo electrónico.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.register_user_direct(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_phone TEXT,
  p_role TEXT DEFAULT 'cliente'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  clean_email TEXT := lower(trim(COALESCE(p_email, '')));
  clean_phone TEXT := trim(COALESCE(p_phone, ''));
  clean_full_name TEXT := trim(COALESCE(p_full_name, ''));
  clean_role TEXT := lower(trim(COALESCE(p_role, 'cliente')));
  v_user_id UUID;
  v_cred_check JSONB;
BEGIN
  -- 1. Validaciones de presencia
  IF clean_email = '' OR clean_phone = '' OR p_password = '' OR clean_full_name = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Todos los campos son obligatorios.');
  END IF;

  -- 2. Validación de nombre: solo letras (incluye acentos y ñ) y espacios
  IF clean_full_name !~ '^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$' OR length(clean_full_name) < 3 THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'El nombre solo debe contener letras y espacios, sin números ni caracteres especiales.'
    );
  END IF;

  -- 3. Validación de correo electrónico (formato estándar de correo)
  IF clean_email !~ '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$' THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com).'
    );
  END IF;

  -- 4. Validar que la contraseña cumpla los requisitos de seguridad
  IF length(p_password) < 8 
     OR p_password !~ '[A-Z]' 
     OR p_password !~ '[a-z]' 
     OR p_password !~ '[0-9]' THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'Para tu seguridad, la contraseña debe tener al menos 8 caracteres e incluir mayúsculas, minúsculas y números.'
    );
  END IF;

  -- 5. Verificar si el correo o teléfono ya existen
  v_cred_check := public.check_registration_credentials(clean_email, clean_phone);

  IF (v_cred_check->>'email_exists')::boolean THEN
    RETURN jsonb_build_object('success', false, 'error', 'Este correo electrónico ya se encuentra registrado. Por favor inicia sesión.');
  END IF;

  IF (v_cred_check->>'phone_exists')::boolean THEN
    RETURN jsonb_build_object('success', false, 'error', 'Este número de teléfono ya se encuentra registrado. Por favor usa otro o inicia sesión.');
  END IF;

  -- 6. Generar nuevo UUID para el usuario
  v_user_id := gen_random_uuid();

  -- 7. Insertar directamente en auth.users con contraseña encriptada (bcrypt) y correo confirmado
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
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name', clean_full_name,
      'phone', clean_phone,
      'role', clean_role
    ),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  -- 8. Crear o actualizar el perfil en public.profiles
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
    clean_phone,
    clean_role,
    true,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    role = EXCLUDED.role,
    updated_at = now();

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'error', null
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', 'No fue posible crear la cuenta en este momento. Por favor verifica tus datos.'
  );
END;
$$;

-- Otorgar permisos de ejecución para clientes anónimos y autenticados
GRANT EXECUTE ON FUNCTION public.register_user_direct(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
