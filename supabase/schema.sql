-- ==============================================================================
-- TRAIGO - ESQUEMA DE BASE DE DATOS Y POLÍTICAS DE SEGURIDAD ESTRICTA (RLS)
-- Servicios: 1) Domicilios / Mandados   2) Motocarros (Transporte)
-- Copia y pega este script en el SQL Editor de Supabase y presiona RUN.
-- ==============================================================================

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLA DE PERFILES (profiles)
-- Vinculada directamente con auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'cliente' CHECK (
    role IN ('cliente', 'repartidor', 'conductor_motocarro', 'comercio', 'administrador')
  ),
  vehicle_plate TEXT,
  vehicle_type TEXT,
  guild_code TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Migración segura si la tabla ya existe
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vehicle_plate TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vehicle_type TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS guild_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vehicle_model TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vehicle_color TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vehicle_photo_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS driver_rating NUMERIC(3,2) DEFAULT 5.0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_rides_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS license_doc_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS soat_doc_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_lat NUMERIC(10,7);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_lng NUMERIC(10,7);
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone);

-- Columnas añadidas para geolocalización y calificación en orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_lat NUMERIC(10,7);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_lng NUMERIC(10,7);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dropoff_lat NUMERIC(10,7);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS dropoff_lng NUMERIC(10,7);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS client_rating INTEGER;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS driver_rating INTEGER;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS rating_comment TEXT;

-- 3. TABLA DE ÓRDENES Y SERVICIOS (orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_type TEXT NOT NULL CHECK (order_type IN ('domicilio', 'motocarro')),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  pickup_address TEXT NOT NULL,
  dropoff_address TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'solicitado' CHECK (
    status IN ('solicitado', 'confirmado', 'en_camino', 'en_sitio', 'finalizado', 'cancelado')
  ),
  payment_method TEXT NOT NULL DEFAULT 'efectivo' CHECK (
    payment_method IN ('efectivo', 'transferencia')
  ),
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para búsquedas ultra-rápidas
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_type_status ON public.orders(order_type, status);
CREATE INDEX IF NOT EXISTS idx_orders_client ON public.orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_driver ON public.orders(driver_id);

-- 4. FUNCIÓN AUXILIAR DE SEGURIDAD (SECURITY DEFINER para consultar rol sin recursión RLS)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 5. TRIGGER AUTOMÁTICO: Crear perfil al registrarse en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role TEXT;
  user_full_name TEXT;
  user_phone TEXT;
BEGIN
  -- Extraer metadatos enviados desde el formulario de registro
  assigned_role := COALESCE(NEW.raw_user_meta_data->>'role', 'cliente');
  user_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuario Traigo');
  user_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');

  -- Validar que el rol sea uno de los permitidos
  IF assigned_role NOT IN ('cliente', 'repartidor', 'conductor_motocarro', 'comercio', 'administrador') THEN
    assigned_role := 'cliente';
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, role, is_available)
  VALUES (
    NEW.id,
    user_full_name,
    user_phone,
    assigned_role,
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6. PROTECCIÓN ESTRICTA: Nadie puede cambiarse el rol a sí mismo
CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND public.get_my_role() <> 'administrador' THEN
    RAISE EXCEPTION 'Operación denegada: no tienes autorización para cambiar tu rol.';
  END IF;
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role ON public.profiles;
CREATE TRIGGER protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_change();

-- 7. ACTIVAR ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Limpieza de políticas previas si existieran
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;

DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
DROP POLICY IF EXISTS "orders_insert_policy" ON public.orders;
DROP POLICY IF EXISTS "orders_update_policy" ON public.orders;

-- 8. POLÍTICAS RLS PARA PROFILES:
-- SELECT: Puedes ver tu propio perfil, los administradores ven todo, y las partes de una orden activa ven los datos de contacto del otro
CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.get_my_role() = 'administrador'
    OR id IN (SELECT driver_id FROM public.orders WHERE client_id = auth.uid())
    OR id IN (SELECT client_id FROM public.orders WHERE driver_id = auth.uid())
  );

-- UPDATE: Cada usuario solo puede editar su propio perfil (y el trigger impide cambiar su rol)
CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- INSERT: El trigger maneja la inserción, pero permitimos self-insert como fallback
CREATE POLICY "profiles_insert_policy"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- 9. POLÍTICAS RLS PARA ORDERS:
-- SELECT:
-- 1. Clientes: SOLO ven sus propios pedidos.
-- 2. Repartidores: ven pedidos de comida/mandados 'solicitados' o los asignados a su ID.
-- 3. Conductores de Motocarro: ven carreras 'solicitadas' de pasajeros o las asignadas a su ID.
-- 4. Administradores: supervisión total.
CREATE POLICY "orders_select_policy"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    client_id = auth.uid()
    OR driver_id = auth.uid()
    OR (
      status = 'solicitado'
      AND order_type = 'domicilio'
      AND public.get_my_role() = 'repartidor'
    )
    OR (
      status = 'solicitado'
      AND order_type = 'motocarro'
      AND public.get_my_role() = 'conductor_motocarro'
    )
    OR public.get_my_role() = 'administrador'
  );

-- INSERT:
-- Solo clientes autenticados pueden crear órdenes
CREATE POLICY "orders_insert_policy"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    client_id = auth.uid()
    AND public.get_my_role() IN ('cliente', 'administrador')
  );

-- UPDATE:
-- 1. Clientes pueden cancelar su orden si sigue en 'solicitado'.
-- 2. Repartidores pueden tomar domicilios 'solicitados' o actualizar los que tienen asignados.
-- 3. Conductores pueden tomar motocarros 'solicitados' o actualizar las carreras que tienen asignadas.
-- 4. Administradores tienen control total.
CREATE POLICY "orders_update_policy"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    (client_id = auth.uid() AND status = 'solicitado')
    OR (driver_id = auth.uid())
    OR (
      driver_id IS NULL
      AND status = 'solicitado'
      AND order_type = 'domicilio'
      AND public.get_my_role() = 'repartidor'
    )
    OR (
      driver_id IS NULL
      AND status = 'solicitado'
      AND order_type = 'motocarro'
      AND public.get_my_role() = 'conductor_motocarro'
    )
    OR public.get_my_role() = 'administrador'
  )
  WITH CHECK (
    (client_id = auth.uid())
    OR (driver_id = auth.uid())
    OR public.get_my_role() = 'administrador'
  );

-- 10. HABILITAR TIEMPO REAL (Realtime)
-- Permite que los repartidores y conductores reciban las solicitudes al instante sin recargar
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END $$;

-- ==============================================================================
-- 11. TABLA DE RESTAURANTES Y TIENDAS (restaurants)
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
  delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  min_price NUMERIC(10, 2) NOT NULL DEFAULT 15000.00,
  image_url TEXT NOT NULL,
  promo_text TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 12. TABLA DE PRODUCTOS / PLATOS (products)
-- ==============================================================================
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
  is_trending BOOLEAN NOT NULL DEFAULT false,
  is_bestseller BOOLEAN NOT NULL DEFAULT false,
  likes_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_products_restaurant ON public.products(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_products_trending ON public.products(is_trending);
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON public.products(is_bestseller);
CREATE INDEX IF NOT EXISTS idx_products_likes ON public.products(likes_count DESC);

-- ==============================================================================
-- 13. TABLA DE PROMOCIONES Y TIQUETES (promotions)
-- ==============================================================================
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

-- ==============================================================================
-- 14. POLÍTICAS RLS PARA LAS NUEVAS TABLAS
-- ==============================================================================
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "restaurants_select_policy" ON public.restaurants;
CREATE POLICY "restaurants_select_policy" ON public.restaurants
  FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "products_select_policy" ON public.products;
CREATE POLICY "products_select_policy" ON public.products
  FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "promotions_select_policy" ON public.promotions;
CREATE POLICY "promotions_select_policy" ON public.promotions
  FOR SELECT TO authenticated, anon USING (is_active = true);

-- Permitir a usuarios autenticados dar like / me encanta a los productos
DROP POLICY IF EXISTS "products_update_likes" ON public.products;
CREATE POLICY "products_update_likes" ON public.products
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

-- ==============================================================================
-- 15. SEED DATA (Datos de Restaurantes, Platos y Tiquetes)
-- ==============================================================================
INSERT INTO public.promotions (code, title, description, discount_percent, service_type)
VALUES
  ('VIAJE50', 'Tiquete 50% DCTO en tu próximo viaje', 'Válido para servicio de transporte en motocarro', 50, 'viajes'),
  ('ENVIOGRATIS', 'Tiquete Domicilio Gratis', 'Aplica en pedidos de comida superiores a $20.000', 100, 'comida'),
  ('TRAIGO10K', 'Vale $10.000 COP de Bienvenida', 'Descuento directo en tu primera compra o viaje', NULL, 'all')
ON CONFLICT (code) DO NOTHING;

-- Insertar Restaurantes de prueba si la tabla está vacía
INSERT INTO public.restaurants (id, name, kind, category, rating, delivery_time, delivery_fee, min_price, image_url, promo_text)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Burger Lab', 'Hamburguesas gourmet & papas', 'comida_rapida', 4.8, '20-30', 0.00, 18900.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=70', 'Envío gratis'),
  ('22222222-2222-2222-2222-222222222222', 'Sushi Zen', 'Japonesa & Poke Bowls', 'gourmet', 4.7, '30-40', 3500.00, 32000.00, 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=70', NULL),
  ('33333333-3333-3333-3333-333333333333', 'Pizzería Napoli', 'Pizza artesanal a la leña', 'tradicional', 4.6, '25-35', 2500.00, 24500.00, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=70', '2x1 hoy'),
  ('44444444-4444-4444-4444-444444444444', 'Arepas & Café', 'Típica Colombiana', 'tradicional', 4.9, '15-25', 1500.00, 12000.00, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=70', NULL),
  ('55555555-5555-5555-5555-555555555555', 'Súper Express', 'Supermercado & Despensa', 'tiendas', 4.5, '35-45', 4000.00, 15000.00, 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=70', NULL),
  ('66666666-6666-6666-6666-666666666666', 'Flores del Valle', 'Regalos & Floristería', 'tiendas', 4.9, '40-50', 5000.00, 45000.00, 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=600&q=70', NULL)
ON CONFLICT (id) DO NOTHING;

-- Insertar Platos / Comidas de prueba
INSERT INTO public.products (id, restaurant_id, name, description, price, image_url, category, is_trending, is_bestseller, likes_count)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Classic Double Smash', 'Doble carne madurada 100g, queso cheddar fundido, cebolla caramelizada y salsa especial', 23900.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70', 'comida_rapida', true, true, 342),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Bacon Truffle Burger', 'Carne angus, tocineta ahumada crujiente, mayonesa trufada en pan brioche artesanal', 28500.00, 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=400&q=70', 'gourmet', true, false, 289),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 'Combo Zen 20 Piezas', 'Salmón roll, Philadelphia roll, Nigiris de atún fresco y palmitos crocantes', 38000.00, 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=70', 'gourmet', true, true, 310),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'Poke Bowl Salmón Fresco', 'Arroz shari, salmón fresco, aguacate hass, edamames, algas nori y salsa ponzu', 32000.00, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=70', 'saludable', true, false, 245),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '33333333-3333-3333-3333-333333333333', 'Pizza Margarita Napolitana', 'Masa madre 48h, salsa pomodoro San Marzano, mozzarella fresca y albahaca', 24500.00, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=70', 'tradicional', false, true, 198),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', '33333333-3333-3333-3333-333333333333', 'Pizza Pepperoni Picante', 'Pepperoni importado, queso mozzarella hilado y toque de orégano campesino', 29000.00, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=400&q=70', 'comida_rapida', true, true, 264),
  ('11112222-3333-4444-5555-666677778888', '44444444-4444-4444-4444-444444444444', 'Arepa de Chócolo con Queso', 'Arepa dulce de maíz tierno con abundante queso campesino derretido', 11500.00, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=70', 'tradicional', false, true, 185),
  ('22223333-4444-5555-6666-777788889999', '44444444-4444-4444-4444-444444444444', 'Arepa Rellena Pollo y Aguacate', 'Arepa blanca asada rellena de pechuga desmechada con guiso criollo y aguacate', 14500.00, 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=70', 'tradicional', true, true, 215),
  ('33334444-5555-6666-7777-888899990000', '11111111-1111-1111-1111-111111111111', 'Papas Rústicas Lab', 'Papas sazonadas con paprika, romero y dip de queso artesanal', 9500.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=400&q=70', 'comida_rapida', false, true, 140),
  ('44445555-6666-7777-8888-999900001111', '11111111-1111-1111-1111-111111111111', 'Malteada Caramelo Salado', 'Helado artesanal de vainilla con sirope de caramelo y sal marina', 12900.00, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=70', 'postres_bebidas', true, false, 178),
  ('55556666-7777-8888-9999-000011112222', '44444444-4444-4444-4444-444444444444', 'Café Filtrado Especial 12oz', 'Café origen Huila notas chocolate y frutos rojos recién preparado', 5800.00, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=70', 'postres_bebidas', false, false, 95),
  ('66667777-8888-9999-0000-111122223333', '22222222-2222-2222-2222-222222222222', 'Gyozas de Cerdo al Vapor', '5 empanaditas japonesas artesanales rellenas de cerdo con salsa teriyaki', 14500.00, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=400&q=70', 'gourmet', false, true, 160)
ON CONFLICT (id) DO NOTHING;


