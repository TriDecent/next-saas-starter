import z from 'zod';

export const ALLOWED_IMAGE_TYPES = {
  avif: 'image/avif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
} as const;

export const MAX_IMG_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_IMG_COUNT = 5;

export const ImgUploadInputSchema = z.object({
  images: z
    .array(
      z.object({
        mimeType: z.literal(Object.values(ALLOWED_IMAGE_TYPES)),
        contentLength: z.number().positive().max(MAX_IMG_SIZE),
      })
    )
    .max(MAX_IMG_COUNT),
  prefix: z.string().optional(),
});
export type ImgUploadInput = z.infer<typeof ImgUploadInputSchema>;
