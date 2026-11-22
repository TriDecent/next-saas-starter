'use server';

import { ImageUploadInputSchema } from '@/features/storage/create-image-upload-url';
import { getFeedbackService } from '@/infrastructure/composition/factory';
import { ajUploadImg, handleDeniedInServerAction } from '@/lib/arcjet';
import { request } from '@arcjet/next';

type UploadFeedbackImagesInput = {
  images: { mimeType: string; contentLength: number }[];
};
export async function createUploadFeedbackImageUrlsAction({
  images,
}: UploadFeedbackImagesInput) {
  const parsed = ImageUploadInputSchema.safeParse({ images });
  if (!parsed.success)
    return {
      type: 'error' as const,
      payload: { message: 'Invalid image upload request.' },
    };

  const decision = await ajUploadImg.protect(await request(), {
    action: 'upload-feedback-img',
    requested: parsed.data.images.length,
  });
  if (decision.isDenied()) handleDeniedInServerAction(decision);

  const service = await getFeedbackService();

  return service.createImageUploadUrls({
    images: parsed.data.images,
  });
}
