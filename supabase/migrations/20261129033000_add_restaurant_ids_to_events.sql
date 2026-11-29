-- Permitir asociar múltiples restaurantes a cada evento
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS restaurant_ids TEXT[] NOT NULL DEFAULT '{}';

UPDATE public.events
SET restaurant_ids = ARRAY[restaurant_id::text]
WHERE restaurant_id IS NOT NULL
  AND COALESCE(array_length(restaurant_ids, 1), 0) = 0;
