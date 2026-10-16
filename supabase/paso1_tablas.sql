-- ==============================================================================
-- PASO 1: CREAR TABLAS Y PERMISOS (EJECUTA ESTO PRIMERO)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('comida_rapida', 'gourmet', 'tradicional', 'postres_bebidas', 'saludable', 'tiendas')
  ),
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.8,
  delivery_time TEXT NOT NULL DEFAULT '25-35',
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  min_price NUMERIC(10, 2) NOT NULL DEFAULT 15000,
  image_url TEXT NOT NULL,
  promo_text TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('comida_rapida', 'gourmet', 'tradicional', 'postres_bebidas', 'saludable', 'tiendas')
  ),
  ingredients TEXT[],
  prep_time TEXT,
  is_trending BOOLEAN NOT NULL DEFAULT false,
  is_bestseller BOOLEAN NOT NULL DEFAULT false,
  likes_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS ingredients TEXT[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS prep_time TEXT;

ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "restaurants_select_policy" ON public.restaurants;
CREATE POLICY "restaurants_select_policy" ON public.restaurants FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "products_select_policy" ON public.products;
CREATE POLICY "products_select_policy" ON public.products FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "products_update_likes" ON public.products;
CREATE POLICY "products_update_likes" ON public.products FOR UPDATE TO authenticated, anon USING (true) WITH CHECK (true);
