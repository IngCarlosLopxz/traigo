-- ========================================================
-- TABLAS PARA CHATS, MENSAJES Y LLAMADAS EN SUPABASE
-- ========================================================

-- 1. Tabla de Chats / Conversaciones
CREATE TABLE IF NOT EXISTS public.chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    driver_name TEXT NOT NULL,
    driver_phone TEXT,
    driver_vehicle TEXT,
    driver_avatar TEXT,
    driver_rating NUMERIC DEFAULT 5.0,
    last_message TEXT DEFAULT '',
    last_message_time TEXT DEFAULT 'Ahora',
    is_active_ride BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabla de Mensajes del Chat
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('customer', 'driver')),
    text TEXT NOT NULL,
    time TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabla de Registro de Llamadas
CREATE TABLE IF NOT EXISTS public.call_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    driver_name TEXT NOT NULL,
    driver_phone TEXT,
    driver_vehicle TEXT,
    driver_avatar TEXT,
    type TEXT DEFAULT 'outgoing',
    call_method TEXT DEFAULT 'app',
    duration TEXT,
    date_formatted TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para búsquedas y rendimiento
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON public.chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chats_user_id ON public.chats(user_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_user_id ON public.call_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_created_at ON public.call_logs(created_at DESC);

-- Habilitar RLS en las 3 tablas
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para acceso anónimo y autenticado (Lectura, Inserción, Actualización y Eliminación)
DO $$
BEGIN
    DROP POLICY IF EXISTS "Public full access chats" ON public.chats;
    CREATE POLICY "Public full access chats" ON public.chats
        FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Public full access chat_messages" ON public.chat_messages;
    CREATE POLICY "Public full access chat_messages" ON public.chat_messages
        FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Public full access call_logs" ON public.call_logs;
    CREATE POLICY "Public full access call_logs" ON public.call_logs
        FOR ALL USING (true) WITH CHECK (true);
END $$;

-- Otorgar permisos a anon y authenticated
GRANT ALL ON public.chats TO anon, authenticated, service_role;
GRANT ALL ON public.chat_messages TO anon, authenticated, service_role;
GRANT ALL ON public.call_logs TO anon, authenticated, service_role;
