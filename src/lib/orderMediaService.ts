import { supabase } from "./supabase";

export const ORDER_ATTACHMENTS_BUCKET = "order-attachments";

export function formatAudioDuration(seconds?: number | null): string {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function getCleanBaseMime(rawMime: string | undefined, fallback: string): string {
  if (!rawMime) return fallback;
  const base = rawMime.split(";")[0].trim().toLowerCase();
  if (!base) return fallback;
  return base;
}

function extensionFromAudioMime(mime: string): string {
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("aac")) return "aac";
  return "webm";
}

export async function compressOrderImage(file: File, maxDimension = 1280): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (typeof document === "undefined" || !file.type.startsWith("image/")) {
    const mime = getCleanBaseMime(file.type, "image/jpeg");
    return {
      blob: file,
      contentType: mime,
      ext: mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg",
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    const finishFallback = () => {
      URL.revokeObjectURL(objectUrl);
      const mime = getCleanBaseMime(file.type, "image/jpeg");
      resolve({
        blob: file,
        contentType: mime,
        ext: mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg",
      });
    };

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          finishFallback();
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (webpBlob) => {
            URL.revokeObjectURL(objectUrl);
            if (webpBlob && webpBlob.size > 0) {
              resolve({ blob: webpBlob, contentType: "image/webp", ext: "webp" });
            } else {
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob && jpegBlob.size > 0) {
                    resolve({ blob: jpegBlob, contentType: "image/jpeg", ext: "jpg" });
                  } else {
                    const mime = getCleanBaseMime(file.type, "image/jpeg");
                    resolve({ blob: file, contentType: mime, ext: "jpg" });
                  }
                },
                "image/jpeg",
                0.82
              );
            }
          },
          "image/webp",
          0.8
        );
      } catch {
        finishFallback();
      }
    };

    img.onerror = finishFallback;
    img.src = objectUrl;
  });
}

export async function uploadOrderImage(userId: string, file: File): Promise<string> {
  const { blob, contentType, ext } = await compressOrderImage(file);
  const rand = Math.random().toString(36).slice(2, 8);
  const filePath = `${userId}/img_${Date.now()}_${rand}.${ext}`;

  const { error } = await supabase.storage
    .from(ORDER_ATTACHMENTS_BUCKET)
    .upload(filePath, blob, {
      contentType,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "No se pudo subir la imagen");
  }

  const { data } = supabase.storage
    .from(ORDER_ATTACHMENTS_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function uploadOrderAudio(
  userId: string,
  blob: Blob,
  rawMimeType?: string
): Promise<string> {
  const contentType = getCleanBaseMime(rawMimeType || blob.type, "audio/webm");
  const ext = extensionFromAudioMime(contentType);
  const rand = Math.random().toString(36).slice(2, 8);
  const filePath = `${userId}/audio_${Date.now()}_${rand}.${ext}`;

  const { error } = await supabase.storage
    .from(ORDER_ATTACHMENTS_BUCKET)
    .upload(filePath, blob, {
      contentType,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || "No se pudo subir la nota de voz");
  }

  const { data } = supabase.storage
    .from(ORDER_ATTACHMENTS_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}
