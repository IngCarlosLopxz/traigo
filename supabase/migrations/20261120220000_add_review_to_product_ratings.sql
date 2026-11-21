-- Add written review and reviewer display name to product_ratings
ALTER TABLE public.product_ratings
  ADD COLUMN IF NOT EXISTS review TEXT,
  ADD COLUMN IF NOT EXISTS reviewer_name TEXT;

-- Enforce max 100 words and max 600 characters on written reviews at the database level
ALTER TABLE public.product_ratings
  DROP CONSTRAINT IF EXISTS product_ratings_review_limit;

ALTER TABLE public.product_ratings
  ADD CONSTRAINT product_ratings_review_limit CHECK (
    review IS NULL
    OR length(btrim(review)) = 0
    OR (
      char_length(btrim(review)) <= 600
      AND array_length(regexp_split_to_array(btrim(review), '\s+'), 1) <= 100
    )
  );
