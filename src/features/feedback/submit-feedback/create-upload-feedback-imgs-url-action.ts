'use server';

import { ImgUploadInputSchema } from '@/features/storage/create-image-upload-url';
import { createImgUploadUrlAction } from '@/features/storage/create-image-upload-url/create-img-upload-url-action';

type UploadFeedbackImgsInput = {
  images: { mimeType: string; contentLength: number }[];
};
export async function createUploadFeedbackImgsUrlAction({
  images,
}: UploadFeedbackImgsInput) {
  const parsed = ImgUploadInputSchema.safeParse({ images });
  if (!parsed.success)
    return {
      type: 'error' as const,
      payload: { message: 'Invalid image upload request.' },
    };

  const { images: validatedImageFiles } = parsed.data;

  return createImgUploadUrlAction({
    images: validatedImageFiles,
    prefix: encodeURI(`/feedback/images/${new Date().toISOString()}`),
  });
}
