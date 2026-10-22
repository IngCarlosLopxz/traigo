-- Migración para control estricto de sesión única por cuenta (Auditoría de Sesión Concurrente)
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS active_session_id TEXT,
  ADD COLUMN IF NOT EXISTS session_updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  ADD COLUMN IF NOT EXISTS last_device_info TEXT;

-- Transmitir todas las columnas en publicaciones en tiempo real para detección instantánea
ALTER TABLE public.profiles REPLICA IDENTITY FULL;

-- Función atómica para registrar inicio de sesión único
CREATE OR REPLACE FUNCTION public.register_active_session(
  p_user_id UUID,
  p_session_id TEXT,
  p_device_info TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET 
    active_session_id = p_session_id,
    session_updated_at = timezone('utc'::text, now()),
    last_device_info = COALESCE(p_device_info, last_device_info),
    updated_at = timezone('utc'::text, now())
  WHERE id = p_user_id;

  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_active_session(UUID, TEXT, TEXT) TO authenticated, anon;
