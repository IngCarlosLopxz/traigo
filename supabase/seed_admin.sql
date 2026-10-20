-- ==============================================================================
-- ASIGNAR ROL DE ADMINISTRADOR A TU USUARIO
-- Reemplaza 'tu_correo@gmail.com' por el correo con el que inicias sesión en Traigo
-- ==============================================================================

UPDATE public.profiles
SET role = 'administrador'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'admin@traigo.app'
);

-- Si deseas otorgarle rol a tu correo personal registrado:
-- UPDATE public.profiles
-- SET role = 'administrador'
-- WHERE id IN (
--   SELECT id FROM auth.users WHERE email = 'tu_correo_aqui@gmail.com'
-- );
