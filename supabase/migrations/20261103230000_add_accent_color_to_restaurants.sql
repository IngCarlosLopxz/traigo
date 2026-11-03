-- ==============================================================================
-- AGREGAR COLUMNA accent_color A restaurants
-- ==============================================================================

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS accent_color TEXT DEFAULT '#10B981';
