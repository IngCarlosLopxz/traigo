-- ==============================================================================
-- MIGRACIÓN: Respaldo Legal (Ley 527/1999 y Ley 1581/2012), Restricciones UNIQUE
-- para Cédula y Teléfono Colombiano (10 dígitos iniciando en 3) y Estado de
-- Verificación para Mototaxis / Conductores de Motocarro y Domiciliarios.
-- ==============================================================================

-- 1. Columnas probatorias de aceptación de Términos y estado de verificación
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_version TEXT,
  ADD COLUMN IF NOT EXISTS verification_status TEXT;

-- 2. Restricción CHECK para estados de verificación de conductores/domiciliarios
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_verification_status_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_verification_status_check
      CHECK (
        verification_status IS NULL
        OR verification_status IN ('pending_verification', 'verified', 'rejected', 'suspended')
      );
  END IF;
END $$;

-- 3. Restricción UNIQUE parcial para teléfono (evita multicuentas, ignorando nulos/vacíos de onboarding OAuth)
DROP INDEX IF EXISTS public.idx_profiles_phone;
CREATE UNIQUE INDEX idx_profiles_phone
  ON public.profiles (phone)
  WHERE phone IS NOT NULL AND trim(phone) <> '';

-- 4. Restricción UNIQUE parcial para cédula / documento de identidad (ignora nulos/vacíos)
DROP INDEX IF EXISTS public.idx_profiles_id_number_unique;
CREATE UNIQUE INDEX idx_profiles_id_number_unique
  ON public.profiles (id_number)
  WHERE id_number IS NOT NULL AND trim(id_number) <> '';

-- 5. Validación en base de datos para formato de celular colombiano (10 dígitos iniciando en 3)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_phone_colombia_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_phone_colombia_check
      CHECK (
        phone IS NULL
        OR trim(phone) = ''
        OR phone ~ '^3[0-9]{9}$'
      ) NOT VALID;
  END IF;

  -- Validar constraint contra filas existentes si todas cumplen el formato colombiano
  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE phone IS NOT NULL
      AND trim(phone) <> ''
      AND phone !~ '^3[0-9]{9}$'
  ) THEN
    ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_phone_colombia_check;
  END IF;
END $$;

-- 6. Actualizar RPC de verificación previa de credenciales (correo, teléfono y cédula)
DROP FUNCTION IF EXISTS public.check_registration_credentials(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.check_registration_credentials(TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.check_registration_credentials(
  target_email TEXT,
  target_phone TEXT,
  target_id_number TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_email TEXT := lower(trim(COALESCE(target_email, '')));
  clean_phone TEXT := regexp_replace(COALESCE(target_phone, ''), '\D', '', 'g');
  last10_phone TEXT;
  clean_id TEXT := regexp_replace(COALESCE(target_id_number, ''), '\D', '', 'g');
  email_found BOOLEAN := false;
  phone_found BOOLEAN := false;
  id_found BOOLEAN := false;
BEGIN
  IF length(clean_phone) = 12 AND left(clean_phone, 3) = '573' THEN
    clean_phone := right(clean_phone, 10);
  END IF;
  last10_phone := CASE WHEN length(clean_phone) >= 10 THEN right(clean_phone, 10) ELSE clean_phone END;

  -- 1. Validar correo electrónico
  IF clean_email <> '' THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users WHERE lower(email) = clean_email
      UNION
      SELECT 1 FROM public.profiles WHERE lower(email) = clean_email
    ) INTO email_found;
  END IF;

  -- 2. Validar número de teléfono colombiano (10 dígitos iniciando en 3)
  IF clean_phone <> '' AND length(clean_phone) >= 7 THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users
      WHERE (phone IS NOT NULL AND right(regexp_replace(phone, '\D', '', 'g'), 10) = last10_phone)
         OR (raw_user_meta_data->>'phone' IS NOT NULL AND right(regexp_replace(raw_user_meta_data->>'phone', '\D', '', 'g'), 10) = last10_phone)
      UNION
      SELECT 1 FROM public.profiles
      WHERE phone IS NOT NULL AND trim(phone) <> ''
        AND right(regexp_replace(phone, '\D', '', 'g'), 10) = last10_phone
    ) INTO phone_found;
  END IF;

  -- 3. Validar cédula / documento de identidad
  IF clean_id <> '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id_number IS NOT NULL AND trim(id_number) <> ''
        AND regexp_replace(id_number, '\D', '', 'g') = clean_id
    ) INTO id_found;
  END IF;

  RETURN jsonb_build_object(
    'email_exists', email_found,
    'phone_exists', phone_found,
    'id_number_exists', id_found
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_registration_credentials(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

-- 7. Actualizar RPC register_user_direct con validación de celular colombiano, cédula única y respaldo legal
DROP FUNCTION IF EXISTS public.register_user_direct(TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.register_user_direct(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT);

CREATE OR REPLACE FUNCTION public.register_user_direct(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_phone TEXT,
  p_role TEXT DEFAULT 'cliente',
  p_id_number TEXT DEFAULT NULL,
  p_terms_accepted_at TIMESTAMPTZ DEFAULT NULL,
  p_terms_version TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  clean_email TEXT := lower(trim(COALESCE(p_email, '')));
  clean_phone TEXT := regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
  clean_full_name TEXT := regexp_replace(trim(COALESCE(p_full_name, '')), '\s{2,}', ' ', 'g');
  clean_role TEXT := lower(trim(COALESCE(p_role, 'cliente')));
  clean_id_number TEXT := NULLIF(regexp_replace(COALESCE(p_id_number, ''), '\D', '', 'g'), '');
  v_terms_accepted_at TIMESTAMPTZ := COALESCE(p_terms_accepted_at, now());
  v_terms_version TEXT := COALESCE(NULLIF(trim(COALESCE(p_terms_version, '')), ''), 'v2.0-2026');
  v_verification_status TEXT;
  v_user_id UUID;
  v_cred_check JSONB;
BEGIN
  -- Normalizar si viene con indicativo +57
  IF length(clean_phone) = 12 AND left(clean_phone, 3) = '573' THEN
    clean_phone := right(clean_phone, 10);
  END IF;

  -- 1. Validaciones de presencia
  IF clean_email = '' OR clean_phone = '' OR p_password = '' OR clean_full_name = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Todos los campos son obligatorios.');
  END IF;

  -- 2. Validación de nombre: solo letras y espacios, entre 3 y 50 caracteres
  IF clean_full_name !~ '^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$'
     OR length(clean_full_name) < 3
     OR length(clean_full_name) > 50 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'El nombre completo debe tener entre 3 y 50 caracteres y contener solo letras y espacios.'
    );
  END IF;

  -- 3. Validación estricta de celular colombiano (10 dígitos comenzando por 3)
  IF clean_phone !~ '^3[0-9]{9}$' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'El número de teléfono debe ser un celular colombiano válido de 10 dígitos iniciando en 3.'
    );
  END IF;

  -- 4. Validación de correo electrónico
  IF clean_email !~ '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Por favor ingresa un correo electrónico válido (ejemplo: usuario@correo.com).'
    );
  END IF;

  -- 5. Validación de contraseña segura
  IF length(p_password) < 8
     OR p_password !~ '[A-Z]'
     OR p_password !~ '[a-z]'
     OR p_password !~ '[0-9]' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Para tu seguridad, la contraseña debe tener al menos 8 caracteres e incluir mayúsculas, minúsculas y números.'
    );
  END IF;

  -- 6. Verificar duplicados de correo, teléfono y cédula
  v_cred_check := public.check_registration_credentials(clean_email, clean_phone, clean_id_number);

  IF (v_cred_check->>'email_exists')::boolean THEN
    RETURN jsonb_build_object('success', false, 'error', 'Este correo electrónico ya se encuentra registrado. Por favor inicia sesión.');
  END IF;

  IF (v_cred_check->>'phone_exists')::boolean THEN
    RETURN jsonb_build_object('success', false, 'error', 'Este número de teléfono ya se encuentra registrado. Por favor usa otro o inicia sesión.');
  END IF;

  IF (v_cred_check->>'id_number_exists')::boolean THEN
    RETURN jsonb_build_object('success', false, 'error', 'Este número de cédula ya se encuentra registrado en otra cuenta.');
  END IF;

  -- 7. Determinar estado inicial de verificación para mototaxis/conductores y domiciliarios
  v_verification_status := CASE
    WHEN clean_role IN ('conductor_motocarro', 'repartidor') THEN 'pending_verification'
    ELSE NULL
  END;

  -- 8. Generar UUID e insertar en auth.users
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
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name', clean_full_name,
      'phone', clean_phone,
      'role', clean_role,
      'id_number', clean_id_number,
      'terms_accepted_at', v_terms_accepted_at,
      'terms_version', v_terms_version,
      'verification_status', v_verification_status
    ),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  -- 9. Crear o actualizar perfil con respaldo probatorio legal
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    id_number,
    role,
    terms_accepted_at,
    terms_version,
    verification_status,
    is_available,
    created_at,
    updated_at
  )
  VALUES (
    v_user_id,
    clean_email,
    clean_full_name,
    clean_phone,
    clean_id_number,
    clean_role,
    v_terms_accepted_at,
    v_terms_version,
    v_verification_status,
    true,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    id_number = COALESCE(EXCLUDED.id_number, public.profiles.id_number),
    role = EXCLUDED.role,
    terms_accepted_at = COALESCE(EXCLUDED.terms_accepted_at, public.profiles.terms_accepted_at),
    terms_version = COALESCE(EXCLUDED.terms_version, public.profiles.terms_version),
    verification_status = COALESCE(EXCLUDED.verification_status, public.profiles.verification_status),
    updated_at = now();

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'error', null
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'El correo, teléfono o número de cédula ya se encuentra registrado en otra cuenta.'
    );
  WHEN check_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'El número de teléfono debe tener 10 dígitos y comenzar por 3.'
    );
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'No fue posible crear la cuenta en este momento. Por favor verifica tus datos.'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_user_direct(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO anon, authenticated, service_role;
