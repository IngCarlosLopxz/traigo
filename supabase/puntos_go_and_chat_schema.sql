-- ==============================================================================
-- TRAIGO - ESQUEMA DE PUNTOS GO, MENSAJES Y LLAMADAS
-- Ejecuta este script en Supabase > SQL Editor y pulsa RUN.
-- Es 100% seguro (idempotente) y crea las tablas si aún no existen con RLS.
-- ==============================================================================

-- 1. TABLA DE BALANCE DE PUNTOS GO (user_points)
CREATE TABLE IF NOT EXISTS public.user_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  balance INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. TABLA DE HISTORIAL DE PUNTOS GO (points_history)
CREATE TABLE IF NOT EXISTS public.points_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. TABLA DE CONVERSACIONES (conversations)
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message TEXT,
  last_message_time TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. TABLA DE MENSAJES DE CHAT (messages)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. TABLA DE HISTORIAL DE LLAMADAS (call_logs)
CREATE TABLE IF NOT EXISTS public.call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  driver_name TEXT,
  driver_phone TEXT,
  call_type TEXT DEFAULT 'outgoing' CHECK (call_type IN ('incoming', 'outgoing', 'missed')),
  duration TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;

-- 7. POLÍTICAS RLS (Acceso por usuario dueño)
DROP POLICY IF EXISTS "user_points_user_policy" ON public.user_points;
CREATE POLICY "user_points_user_policy" ON public.user_points
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "points_history_user_policy" ON public.points_history;
CREATE POLICY "points_history_user_policy" ON public.points_history
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "conversations_user_policy" ON public.conversations;
CREATE POLICY "conversations_user_policy" ON public.conversations
  FOR ALL TO authenticated
  USING (user_id = auth.uid() OR driver_id = auth.uid())
  WITH CHECK (user_id = auth.uid() OR driver_id = auth.uid());

DROP POLICY IF EXISTS "messages_user_policy" ON public.messages;
CREATE POLICY "messages_user_policy" ON public.messages
  FOR ALL TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid())
  WITH CHECK (sender_id = auth.uid());

DROP POLICY IF EXISTS "call_logs_user_policy" ON public.call_logs;
CREATE POLICY "call_logs_user_policy" ON public.call_logs
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 8. TRIGGER AUTOMÁTICO: Inicializar Puntos Go en 0 para cada nuevo usuario
CREATE OR REPLACE FUNCTION public.handle_new_user_points()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.user_points (user_id, balance)
  VALUES (NEW.id, 0)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_new_user_points ON public.profiles;
CREATE TRIGGER tr_new_user_points
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_points();

-- Inicializar Puntos Go en 0 para perfiles existentes que no tengan registro
INSERT INTO public.user_points (user_id, balance)
SELECT id, 0 FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
