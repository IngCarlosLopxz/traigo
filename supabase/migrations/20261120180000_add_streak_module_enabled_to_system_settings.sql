-- Habilitar columna streak_module_enabled en la tabla system_settings
ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS streak_module_enabled BOOLEAN NOT NULL DEFAULT true;
