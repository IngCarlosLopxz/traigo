-- Agregar lista explícita de productos asociados a cada evento
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS product_ids TEXT[] NOT NULL DEFAULT '{}';
