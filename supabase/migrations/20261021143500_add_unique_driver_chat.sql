-- Eliminar duplicados si existieran y crear índice único
DELETE FROM public.chats a USING public.chats b
WHERE a.id < b.id AND a.driver_name = b.driver_name;

-- Índice único por nombre de conductor para evitar duplicados en la base de datos
CREATE UNIQUE INDEX IF NOT EXISTS idx_chats_unique_driver_name ON public.chats(driver_name);
