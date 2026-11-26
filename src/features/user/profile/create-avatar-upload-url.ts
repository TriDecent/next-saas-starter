'use server';

import { ImageUploadInputSchema } from '@/features/storage/create-image-upload-url';
import { getUserService } from '@/infrastructure/composition/factory';
import { ajUploadImg, handleDeniedInServerAction } from '@/lib/arcjet';
import type { ServiceResult } from '@/shared/types';
import { request } from '@arcjet/next';

export async function createAvatarUploadUrlAction(
  input: CreateAvatarUploadUrlInput
): Promise<CreateAvatarUploadUrlResult> {
  const [service, req] = await Promise.all([getUserService(), request()]);

  const parsed = ImageUploadInputSchema.safeParse({ images: [input] });
  if (!parsed.success)
    return { type: 'error', payload: { message: 'Invalid input.' } };

  const decision = await ajUploadImg.protect(req, {
    action: 'upload-avatar',
    requested: parsed.data.images.length,
  });
  if (decision.isDenied()) handleDeniedInServerAction(decision);

  const avatar = parsed.data.images.at(0)!; // already validated that there is at least one image in the array
  return service.createAvatarUploadUrl(avatar);
}

type CreateAvatarUploadUrlInput = { mimeType: string; contentLength: number };
type CreateAvatarUploadUrlResult = ServiceResult<
  { url: string; key: string },
  { message: string }
>;
