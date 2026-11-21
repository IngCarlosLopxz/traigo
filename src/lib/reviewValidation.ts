export const MAX_REVIEW_WORDS = 100;
export const MAX_REVIEW_CHARS = 600;
export const MIN_REVIEW_CHARS = 3;

export interface ProductReviewItem {
  id: string;
  user_id: string;
  product_id: string;
  rating: number;
  review: string | null;
  reviewer_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewValidationResult {
  valid: boolean;
  error?: string;
  cleanedReview: string;
  wordCount: number;
  charCount: number;
}

export function sanitizeReviewText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countReviewWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function validateProductReview(
  rating: number,
  rawReview: string,
  options?: { requireText?: boolean }
): ReviewValidationResult {
  const cleanedReview = sanitizeReviewText(rawReview);
  const wordCount = countReviewWords(cleanedReview);
  const charCount = cleanedReview.length;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      valid: false,
      error: "Selecciona una calificación de 1 a 5 estrellas.",
      cleanedReview,
      wordCount,
      charCount,
    };
  }

  if (options?.requireText && charCount === 0) {
    return {
      valid: false,
      error: "Escribe una breve reseña antes de publicar.",
      cleanedReview,
      wordCount,
      charCount,
    };
  }

  if (charCount > 0 && charCount < MIN_REVIEW_CHARS) {
    return {
      valid: false,
      error: `La reseña debe tener al menos ${MIN_REVIEW_CHARS} caracteres.`,
      cleanedReview,
      wordCount,
      charCount,
    };
  }

  if (wordCount > MAX_REVIEW_WORDS) {
    return {
      valid: false,
      error: `La reseña no puede superar las ${MAX_REVIEW_WORDS} palabras (llevas ${wordCount}).`,
      cleanedReview,
      wordCount,
      charCount,
    };
  }

  if (charCount > MAX_REVIEW_CHARS) {
    return {
      valid: false,
      error: `La reseña no puede superar los ${MAX_REVIEW_CHARS} caracteres.`,
      cleanedReview,
      wordCount,
      charCount,
    };
  }

  return {
    valid: true,
    cleanedReview,
    wordCount,
    charCount,
  };
}
