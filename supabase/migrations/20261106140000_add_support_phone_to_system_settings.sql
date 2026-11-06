-- Agregar columna support_phone a la tabla system_settings si no existe
ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS support_phone TEXT DEFAULT '+57 318 159 8293';
