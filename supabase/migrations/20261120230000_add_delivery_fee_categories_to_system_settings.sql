-- ==============================================================================
-- AGREGAR TARIFAS DE ENTREGA CATEGORIZADAS A system_settings (TIEMPO REAL)
-- ==============================================================================

ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS delivery_fee_categories JSONB DEFAULT '[
    {"id":"normal","label":"Tarifa normal","amount":3000,"description":"Envío estándar"},
    {"id":"lluvia","label":"Día lluvioso","amount":5000,"description":"Recargo por lluvia"},
    {"id":"hora_pico","label":"Alta demanda","amount":4500,"description":"Hora pico o tráfico alto"},
    {"id":"nocturna","label":"Tarifa nocturna","amount":4000,"description":"Horario nocturno"},
    {"id":"gratis","label":"Envío gratis","amount":0,"description":"Promoción sin costo de envío"}
  ]'::jsonb,
  ADD COLUMN IF NOT EXISTS active_delivery_fee_id TEXT DEFAULT 'normal';
