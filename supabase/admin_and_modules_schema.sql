-- ==============================================================================
-- TRAIGO - ESQUEMA COMPLETO Y AUTOCONTENIDO PARA PANEL ADMINISTRADOR Y MÓDULOS
-- Ejecuta todo este script en Supabase > SQL Editor y presiona RUN.
-- Es 100% seguro (idempotente) y crea las tablas si aún no existen.
-- ==============================================================================

-- 1. FUNCIÓN DE SEGURIDAD PARA DETECTAR ROL SIN RECURSIÓN
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 2. TABLA DE CONFIGURACIÓN GLOBAL Y CONTROL DE MÓDULOS (system_settings)
CREATE TABLE IF NOT EXISTS public.system_settings (
  id TEXT PRIMARY KEY DEFAULT 'current',
  app_active BOOLEAN NOT NULL DEFAULT true,
  maintenance_message TEXT NOT NULL DEFAULT 'Traigo está realizando mejoras en el sistema. Volvemos en unos minutos.',
  motocarro_module_enabled BOOLEAN NOT NULL DEFAULT true,
  food_module_enabled BOOLEAN NOT NULL DEFAULT true,
  persons_module_enabled BOOLEAN NOT NULL DEFAULT true,
  guilds_module_enabled BOOLEAN NOT NULL DEFAULT true,
  promos_module_enabled BOOLEAN NOT NULL DEFAULT true,
  points_per_thousand_cop INTEGER NOT NULL DEFAULT 10,
  point_exchange_value_cop NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  min_points_redemption INTEGER NOT NULL DEFAULT 500,
  support_phone TEXT NOT NULL DEFAULT '+57 300 123 4567',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.system_settings (
  id, app_active, maintenance_message, motocarro_module_enabled,
  food_module_enabled, persons_module_enabled, guilds_module_enabled,
  promos_module_enabled, points_per_thousand_cop, point_exchange_value_cop,
  min_points_redemption, support_phone
)
VALUES (
  'current', true, 'Traigo está realizando mejoras en el sistema. Volvemos en unos minutos.',
  true, true, true, true, true, 10, 10.00, 500, '+57 300 123 4567'
)
ON CONFLICT (id) DO NOTHING;

-- 3. TABLA DE GREMIOS Y SINDICATOS (guilds)
CREATE TABLE IF NOT EXISTS public.guilds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Sincelejo',
  leader_name TEXT,
  member_count INTEGER NOT NULL DEFAULT 0,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.8,
  ranking_position INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.guilds (code, name, city, leader_name, member_count, rating, ranking_position, is_active)
VALUES
  ('GREMIO-SINCELEJO', 'Motocarros Unidos Sincelejo', 'Sincelejo', 'Carlos Márquez', 48, 4.9, 1, true),
  ('MOTO-PRO', 'Asociación Motocarristas Pro', 'Sincelejo', 'Hernán Gómez', 32, 4.7, 2, true),
  ('TRAIGO-OFFICIAL', 'Flota Oficial Traigo Express', 'Sincelejo', 'Coordinación Traigo', 65, 5.0, 3, true),
  ('GREMIO-COROZAL', 'Línea Intermunicipal Corozal', 'Corozal', 'Jorge Pérez', 19, 4.6, 4, true)
ON CONFLICT (code) DO NOTHING;

-- 4. TABLA DE BANNERS PUBLICITARIOS (banners)
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  tag TEXT NOT NULL DEFAULT 'PROMO',
  image_url TEXT NOT NULL,
  accent_color TEXT NOT NULL DEFAULT '#fef08a',
  link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.banners (title, subtitle, tag, image_url, accent_color, is_active, sort_order)
VALUES
  ('20% DCTO en Sushi Zen', 'En todos los combos familiares de fin de semana', 'DESTACADO', 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=70', '#e0e7ff', true, 1),
  ('Pide tu Motocarro en 2 min', 'Tarifa preferencial sin cobro dinámico en Sincelejo', 'TRANSPORTE', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=70', '#fef08a', true, 2),
  ('Postres con Envío Gratis', 'Por compras mayores a $20.000 en repostería artesanal', 'DULCE', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=70', '#fbcfe8', true, 3)
ON CONFLICT DO NOTHING;

-- 5. TABLA DE PROMOCIONES Y TIQUETES (promotions)
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  discount_percent INT,
  discount_amount NUMERIC(10, 2),
  service_type TEXT NOT NULL DEFAULT 'all' CHECK (service_type IN ('all', 'comida', 'viajes')),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.promotions (code, title, description, discount_percent, service_type)
VALUES
  ('VIAJE50', 'Tiquete 50% DCTO en tu próximo viaje', 'Válido para servicio de transporte en motocarro', 50, 'viajes'),
  ('ENVIOGRATIS', 'Tiquete Domicilio Gratis', 'Aplica en pedidos de comida superiores a $20.000', 100, 'comida'),
  ('TRAIGO10K', 'Vale $10.000 COP de Bienvenida', 'Descuento directo en tu primera compra o viaje', NULL, 'all')
ON CONFLICT (code) DO NOTHING;

-- 6. TABLA DE RESTAURANTES (restaurants)
CREATE TABLE IF NOT EXISTS public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('comida_rapida', 'gourmet', 'tradicional', 'postres_bebidas', 'saludable', 'tiendas')
  ),
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.8,
  delivery_time TEXT NOT NULL DEFAULT '25-35',
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  min_price NUMERIC(10, 2) NOT NULL DEFAULT 15000.00,
  image_url TEXT NOT NULL,
  promo_text TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. TABLA DE PRODUCTOS / PLATOS (products)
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

-- 8. HABILITAR ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guilds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- 9. POLÍTICAS DE LECTURA PÚBLICAS (SELECT)
DROP POLICY IF EXISTS "settings_select_all" ON public.system_settings;
CREATE POLICY "settings_select_all" ON public.system_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "guilds_select_all" ON public.guilds;
CREATE POLICY "guilds_select_all" ON public.guilds FOR SELECT USING (true);

DROP POLICY IF EXISTS "banners_select_all" ON public.banners;
CREATE POLICY "banners_select_all" ON public.banners FOR SELECT USING (true);

DROP POLICY IF EXISTS "promotions_select_policy" ON public.promotions;
CREATE POLICY "promotions_select_policy" ON public.promotions FOR SELECT USING (true);

DROP POLICY IF EXISTS "restaurants_select_policy" ON public.restaurants;
CREATE POLICY "restaurants_select_policy" ON public.restaurants FOR SELECT USING (true);

DROP POLICY IF EXISTS "products_select_policy" ON public.products;
CREATE POLICY "products_select_policy" ON public.products FOR SELECT USING (true);

-- 10. POLÍTICAS DE ADMINISTRACIÓN TOTAL (INSERT, UPDATE, DELETE)
DROP POLICY IF EXISTS "settings_admin_all" ON public.system_settings;
CREATE POLICY "settings_admin_all" ON public.system_settings FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

DROP POLICY IF EXISTS "guilds_admin_all" ON public.guilds;
CREATE POLICY "guilds_admin_all" ON public.guilds FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

DROP POLICY IF EXISTS "banners_admin_all" ON public.banners;
CREATE POLICY "banners_admin_all" ON public.banners FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

DROP POLICY IF EXISTS "promotions_admin_all" ON public.promotions;
CREATE POLICY "promotions_admin_all" ON public.promotions FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

DROP POLICY IF EXISTS "restaurants_admin_all" ON public.restaurants;
CREATE POLICY "restaurants_admin_all" ON public.restaurants FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

DROP POLICY IF EXISTS "products_admin_all" ON public.products;
CREATE POLICY "products_admin_all" ON public.products FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'administrador')
  WITH CHECK (public.get_my_role() = 'administrador');

-- 11. FUNCIÓN PARA ASIGNAR ROL DE ADMINISTRADOR FÁCILMENTE
CREATE OR REPLACE FUNCTION public.make_user_admin(target_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = target_email;
  IF NOT FOUND THEN
    RETURN 'Usuario con correo ' || target_email || ' no encontrado en auth.users.';
  END IF;

  UPDATE public.profiles
  SET role = 'administrador'
  WHERE id = v_user_id;

  RETURN 'El usuario ' || target_email || ' ahora tiene el rol de Administrador.';
END;
$$;
