-- ==============================================================================
-- 1. BUCKET DE STORAGE ORGANIZADO POR CARPETAS (restaurants, products, banners, guilds)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'traigo-media',
  'traigo-media',
  true,
  1048576,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 1048576,
  allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "traigo_media_public_read" ON storage.objects;
CREATE POLICY "traigo_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'traigo-media');

DROP POLICY IF EXISTS "traigo_media_admin_insert" ON storage.objects;
CREATE POLICY "traigo_media_admin_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'traigo-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrador'
    )
  );

DROP POLICY IF EXISTS "traigo_media_admin_update" ON storage.objects;
CREATE POLICY "traigo_media_admin_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'traigo-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrador'
    )
  );

DROP POLICY IF EXISTS "traigo_media_admin_delete" ON storage.objects;
CREATE POLICY "traigo_media_admin_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'traigo-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrador'
    )
  );

-- ==============================================================================
-- 2. FOTO PARA GREMIOS (guilds.image_url)
-- ==============================================================================
ALTER TABLE public.guilds
  ADD COLUMN IF NOT EXISTS image_url TEXT;

-- ==============================================================================
-- 3. ACTUALIZACIÓN AUTOMÁTICA DE TENDENCIA Y MÁS VENDIDO EN PLATOS
--    (Compatible con activación/desactivación manual desde el panel admin)
-- ==============================================================================
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sales_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.recalculate_product_rating() RETURNS TRIGGER AS $$
DECLARE
  target_id UUID;
  avg_val NUMERIC(3,2);
  cnt_val INTEGER;
BEGIN
  target_id := COALESCE(NEW.product_id, OLD.product_id);
  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0), COUNT(*)
    INTO avg_val, cnt_val
    FROM public.product_ratings
   WHERE product_id = target_id;

  UPDATE public.products
  SET
    rating = avg_val,
    rating_count = cnt_val,
    is_trending = CASE
      WHEN (avg_val >= 4.2 AND cnt_val >= 2) OR likes_count >= 3 THEN true
      ELSE is_trending
    END,
    is_bestseller = CASE
      WHEN (avg_val >= 4.0 AND cnt_val >= 3) OR sales_count >= 5 THEN true
      ELSE is_bestseller
    END
  WHERE id = target_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.recalculate_product_likes() RETURNS TRIGGER AS $$
DECLARE
  target_id UUID;
  likes_val INTEGER;
BEGIN
  target_id := COALESCE(NEW.product_id, OLD.product_id);
  SELECT COUNT(*) INTO likes_val FROM public.product_likes WHERE product_id = target_id;

  UPDATE public.products
  SET
    likes_count = likes_val,
    is_trending = CASE
      WHEN likes_val >= 3 THEN true
      ELSE is_trending
    END
  WHERE id = target_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.recalculate_product_sales_from_order() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_type = 'domicilio'
     AND NEW.status = 'finalizado'
     AND (OLD IS NULL OR OLD.status IS DISTINCT FROM 'finalizado')
     AND NEW.description IS NOT NULL
  THEN
    UPDATE public.products
    SET
      sales_count = sales_count + 1,
      is_bestseller = CASE
        WHEN sales_count + 1 >= 5 THEN true
        ELSE is_bestseller
      END
    WHERE position(lower(name) IN lower(NEW.description)) > 0;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_recalc_product_sales ON public.orders;
CREATE TRIGGER trg_recalc_product_sales
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_product_sales_from_order();
