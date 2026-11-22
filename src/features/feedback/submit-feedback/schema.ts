import {
  ALLOWED_IMAGE_TYPES,
  ImageUploadInputSchema,
  MAX_IMG_COUNT,
  MAX_IMG_SIZE,
} from '@/features/storage/create-image-upload-url';
import { FeedbackType } from '@/generated/prisma/browser';
import z from 'zod';

export const MAX_FEEDBACK_LENGTH = 2000;

const ImageSchema = ImageUploadInputSchema.shape.images.unwrap();
export const SubmitFeedbackSchema = z.object({
  type: z.enum(Object.values(FeedbackType)),
  message: z.string().min(10).max(MAX_FEEDBACK_LENGTH),
  pageUrl: z.url(),
  images: z
    .array(ImageSchema.extend({ key: z.string().nonempty() }))
    .optional(),
});

export type SubmitFeedbackInput = z.infer<typeof SubmitFeedbackSchema>;

const ALLOWED_IMG_TYPES = new Set(Object.values<string>(ALLOWED_IMAGE_TYPES));

type AllowedImageMimeType =
  (typeof ALLOWED_IMAGE_TYPES)[keyof typeof ALLOWED_IMAGE_TYPES];
type AllowedImageFile = File & { type: AllowedImageMimeType };
export const ImageFileSchema = z.object({
  imageFiles: z
    .array(
      z
        .file()
        .refine(
          (file): file is AllowedImageFile =>
            ALLOWED_IMG_TYPES.has(file.type) && file.size <= MAX_IMG_SIZE,
          {
            error: `Invalid image file. Please upload a valid image ${Array.from(ALLOWED_IMG_TYPES).join(', ')} smaller than ${MAX_IMG_SIZE / (1024 * 1024)}MB.`,
          }
        )
    )
    .max(MAX_IMG_COUNT, {
      error: `You can upload a maximum of ${MAX_IMG_COUNT} images.`,
    }),
});

export const SubmitFeedbackFormSchema = SubmitFeedbackSchema.omit({
  images: true,
}).extend(ImageFileSchema.shape);
export type SubmitFeedbackFormInput = z.input<typeof SubmitFeedbackFormSchema>;
export type SubmitFeedbackFormOutput = z.output<
  typeof SubmitFeedbackFormSchema
>;
