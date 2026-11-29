-- ============================================================================
-- MÓDULO DE EVENTOS Y ANUNCIOS (Traigo)
-- Pensado para eventos de comida, festivales, promociones especiales y anuncios.
-- Reutiliza el bucket público `traigo-media` (carpeta `events/`) y evita Realtime
-- para mantener el consumo mínimo en el plan Free de Supabase.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT 'EVENTO',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'comida' CHECK (
    category IN ('comida', 'festival', 'promocion', 'comunidad', 'otro')
  ),
  location TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE SET NULL,
  cta_label TEXT NOT NULL DEFAULT 'Ver evento',
  accent_color TEXT NOT NULL DEFAULT '#10B981',
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  show_as_popup BOOLEAN NOT NULL DEFAULT false,
  show_in_food BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT events_valid_dates_chk CHECK (
    ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at
  )
);

-- Índices ligeros orientados a las consultas de clientes y vista de Comida
CREATE INDEX IF NOT EXISTS idx_events_active_order
  ON public.events (is_active, sort_order, starts_at);

CREATE INDEX IF NOT EXISTS idx_events_popup_active
  ON public.events (sort_order, updated_at DESC)
  WHERE is_active = true AND show_as_popup = true;

CREATE INDEX IF NOT EXISTS idx_events_food_active
  ON public.events (sort_order, starts_at)
  WHERE is_active = true AND show_in_food = true;

CREATE INDEX IF NOT EXISTS idx_events_restaurant_id
  ON public.events (restaurant_id)
  WHERE restaurant_id IS NOT NULL;

-- Trigger para actualizar `updated_at` automáticamente al editar un evento
-- (clave para que un anuncio emergente actualizado vuelva a mostrarse al cliente)
CREATE OR REPLACE FUNCTION public.set_events_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_events_updated_at();

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Lectura: cualquier usuario (anon o autenticado) ve eventos activos;
-- los administradores ven todos (activos e inactivos) para gestionarlos.
DROP POLICY IF EXISTS "events_select_active_or_admin" ON public.events;
CREATE POLICY "events_select_active_or_admin"
  ON public.events
  FOR SELECT
  USING (
    is_active = true
    OR COALESCE(public.get_my_role(), '') = 'administrador'
  );

-- Escritura completa (INSERT, UPDATE, DELETE) reservada exclusivamente al administrador
DROP POLICY IF EXISTS "events_admin_all" ON public.events;
CREATE POLICY "events_admin_all"
  ON public.events
  FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

-- Garantizar que el bucket `traigo-media` exista (idempotente; ya creado en migración previa)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'traigo-media',
  'traigo-media',
  true,
  1048576,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Nota: NO se agrega `public.events` a `supabase_realtime` para ahorrar conexiones
-- y eventos en el plan Free de Supabase. El cliente usa consultas ligeras con caché TTL.
