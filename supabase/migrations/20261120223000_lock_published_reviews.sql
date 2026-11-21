-- Lock published reviews: once a written review is published, it cannot be deleted or replaced.
-- Ensures strictly one review per account per product (already guarded by UNIQUE (user_id, product_id)).

DROP POLICY IF EXISTS product_ratings_delete_own ON public.product_ratings;

DROP POLICY IF EXISTS product_ratings_update_own ON public.product_ratings;
CREATE POLICY product_ratings_update_own
  ON public.product_ratings
  FOR UPDATE
  USING (
    auth.uid() = user_id
    AND (review IS NULL OR btrim(review) = '')
  )
  WITH CHECK (auth.uid() = user_id);
