-- Add rating and rating_count to products (starting at 0)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;

-- User product ratings table
CREATE TABLE IF NOT EXISTS public.product_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- User product likes (Me encanta) table
CREATE TABLE IF NOT EXISTS public.product_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

ALTER TABLE public.product_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_ratings_select_all ON public.product_ratings;
CREATE POLICY product_ratings_select_all ON public.product_ratings FOR SELECT USING (true);

DROP POLICY IF EXISTS product_ratings_insert_own ON public.product_ratings;
CREATE POLICY product_ratings_insert_own ON public.product_ratings FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS product_ratings_update_own ON public.product_ratings;
CREATE POLICY product_ratings_update_own ON public.product_ratings FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS product_ratings_delete_own ON public.product_ratings;
CREATE POLICY product_ratings_delete_own ON public.product_ratings FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS product_likes_select_own ON public.product_likes;
CREATE POLICY product_likes_select_own ON public.product_likes FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS product_likes_insert_own ON public.product_likes;
CREATE POLICY product_likes_insert_own ON public.product_likes FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS product_likes_delete_own ON public.product_likes;
CREATE POLICY product_likes_delete_own ON public.product_likes FOR DELETE USING (auth.uid() = user_id);

-- Triggers to keep products.rating, products.rating_count, and products.likes_count in sync
CREATE OR REPLACE FUNCTION public.recalculate_product_rating() RETURNS TRIGGER AS $$
DECLARE target_id UUID;
BEGIN
  target_id := COALESCE(NEW.product_id, OLD.product_id);
  UPDATE public.products
  SET
    rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM public.product_ratings WHERE product_id = target_id), 0),
    rating_count = (SELECT COUNT(*) FROM public.product_ratings WHERE product_id = target_id)
  WHERE id = target_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_recalc_product_rating ON public.product_ratings;
CREATE TRIGGER trg_recalc_product_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.product_ratings
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_product_rating();

CREATE OR REPLACE FUNCTION public.recalculate_product_likes() RETURNS TRIGGER AS $$
DECLARE target_id UUID;
BEGIN
  target_id := COALESCE(NEW.product_id, OLD.product_id);
  UPDATE public.products
  SET likes_count = (SELECT COUNT(*) FROM public.product_likes WHERE product_id = target_id)
  WHERE id = target_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_recalc_product_likes ON public.product_likes;
CREATE TRIGGER trg_recalc_product_likes
  AFTER INSERT OR DELETE ON public.product_likes
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_product_likes();
