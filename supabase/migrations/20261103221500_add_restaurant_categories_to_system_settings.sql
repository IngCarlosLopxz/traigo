-- ==============================================================================
-- AGREGAR COLUMNA restaurant_categories A system_settings
-- ==============================================================================

ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS restaurant_categories JSONB DEFAULT '[]'::jsonb;
