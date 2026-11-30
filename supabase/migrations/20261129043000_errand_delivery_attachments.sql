-- ============================================================================
-- MÓDULO DE ENVÍOS / MANDADOS CON AUDIO E IMÁGENES PARA DOMICILIARIOS
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_errand BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS audio_url TEXT,
  ADD COLUMN IF NOT EXISTS audio_duration_sec INTEGER,
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_orders_client_errands
  ON public.orders (client_id, created_at DESC)
  WHERE is_errand = true;

-- Bucket dedicado para notas de voz e imágenes adjuntas a pedidos y envíos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'order-attachments',
  'order-attachments',
  true,
  5242880,
  ARRAY[
    'image/webp',
    'image/jpeg',
    'image/png',
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
    'audio/wav',
    'audio/aac',
    'audio/x-m4a'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Políticas de Storage para `order-attachments`
DROP POLICY IF EXISTS "order_attachments_public_read" ON storage.objects;
CREATE POLICY "order_attachments_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'order-attachments');

DROP POLICY IF EXISTS "order_attachments_auth_insert" ON storage.objects;
CREATE POLICY "order_attachments_auth_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'order-attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "order_attachments_owner_delete" ON storage.objects;
CREATE POLICY "order_attachments_owner_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'order-attachments'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR COALESCE(public.get_my_role(), '') = 'administrador'
    )
  );
