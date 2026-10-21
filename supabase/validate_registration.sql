-- Función RPC para validar si el correo o el teléfono ya existen en el sistema
CREATE OR REPLACE FUNCTION public.check_registration_credentials(
  target_email TEXT,
  target_phone TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_email TEXT := lower(trim(COALESCE(target_email, '')));
  clean_phone TEXT := regexp_replace(COALESCE(target_phone, ''), '\D', '', 'g');
  last10_phone TEXT := CASE WHEN length(clean_phone) >= 10 THEN right(clean_phone, 10) ELSE clean_phone END;
  email_found BOOLEAN := false;
  phone_found BOOLEAN := false;
BEGIN
  -- 1. Validar correo electrónico
  IF clean_email != '' THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users WHERE lower(email) = clean_email
      UNION
      SELECT 1 FROM public.profiles WHERE lower(email) = clean_email
    ) INTO email_found;
  END IF;

  -- 2. Validar número de teléfono (últimos 10 dígitos o coincidencia exacta de dígitos)
  IF clean_phone != '' AND length(clean_phone) >= 7 THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users 
      WHERE (phone IS NOT NULL AND right(regexp_replace(phone, '\D', '', 'g'), 10) = last10_phone)
         OR (raw_user_meta_data->>'phone' IS NOT NULL AND right(regexp_replace(raw_user_meta_data->>'phone', '\D', '', 'g'), 10) = last10_phone)
      UNION
      SELECT 1 FROM public.profiles 
      WHERE phone IS NOT NULL AND phone != '' 
        AND right(regexp_replace(phone, '\D', '', 'g'), 10) = last10_phone
    ) INTO phone_found;
  END IF;

  RETURN jsonb_build_object(
    'email_exists', email_found,
    'phone_exists', phone_found
  );
END;
$$;

-- Permisos de ejecución para clientes anónimos y autenticados
GRANT EXECUTE ON FUNCTION public.check_registration_credentials(TEXT, TEXT) TO anon, authenticated, service_role;

-- Actualizar trigger handle_new_user para sincronizar teléfono y correo en profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role, is_available)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuario Traigo'),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'cliente'),
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      phone = CASE 
        WHEN profiles.phone IS NULL OR profiles.phone = '' 
        THEN EXCLUDED.phone 
        ELSE profiles.phone 
      END,
      full_name = CASE 
        WHEN profiles.full_name = 'Usuario Traigo' OR profiles.full_name IS NULL OR profiles.full_name = '' 
        THEN EXCLUDED.full_name 
        ELSE profiles.full_name 
      END;

  RETURN NEW;
END;
$$;
