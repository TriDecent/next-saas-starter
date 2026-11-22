import z from 'zod';

export const ALLOWED_IMAGE_TYPES = {
  avif: 'image/avif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
} as const;

export const MAX_IMG_SIZE = 5 * 1024 * 1024; // 5MB
export const MIN_IMG_COUNT = 1;
export const MAX_IMG_COUNT = 5;

export const ImageUploadInputSchema = z.object({
  images: z
    .array(
      z.object({
        mimeType: z.literal(Object.values(ALLOWED_IMAGE_TYPES)),
        contentLength: z.number().positive().max(MAX_IMG_SIZE),
      })
    )
    .min(MIN_IMG_COUNT)
    .max(MAX_IMG_COUNT),
});
export type ImageUploadInput = z.infer<typeof ImageUploadInputSchema>;
