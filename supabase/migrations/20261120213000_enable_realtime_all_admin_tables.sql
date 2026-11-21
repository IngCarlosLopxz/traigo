-- ==============================================================================
-- HABILITAR SUPABASE REALTIME PARA TODAS LAS TABLAS OPERATIVAS DE TRAIGO
-- ==============================================================================
DO $$
DECLARE
  tbl TEXT;
  target_tables TEXT[] := ARRAY[
    'restaurants',
    'products',
    'banners',
    'guilds',
    'promotions',
    'product_ratings',
    'product_likes',
    'messages',
    'chat_messages',
    'orders',
    'profiles',
    'system_settings'
  ];
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      END IF;
    END IF;
  END LOOP;
END $$;
