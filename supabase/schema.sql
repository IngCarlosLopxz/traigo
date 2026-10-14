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
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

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
