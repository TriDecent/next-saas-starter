'use server';

import { getStorageService } from '@/infrastructure/composition/factory';
import { ajUploadImg, handleDeniedInServerAction } from '@/lib/arcjet';
import type { ServiceResult } from '@/shared/types';
import { request } from '@arcjet/next';
import type { GetSignedUrlResult } from '../dtos';
import { ImgUploadInputSchema, type ImgUploadInput } from './schema';

type GetUploadUrlSuccessPayload = Extract<
  GetSignedUrlResult,
  { type: 'success' }
>['payload'][];
type GetUploadUrlErrorPayload = Extract<
  GetSignedUrlResult,
  { type: 'error' }
>['payload'];
type GetImgUploadUrlResult = ServiceResult<
  GetUploadUrlSuccessPayload,
  GetUploadUrlErrorPayload
>;

export async function createImgUploadUrlAction(
  input: ImgUploadInput
): Promise<GetImgUploadUrlResult> {
  const parsed = ImgUploadInputSchema.safeParse(input);
  if (!parsed.success)
    return {
      type: 'error',
      payload: { message: 'Invalid image upload request.' },
    };

  const { imgs, prefix } = parsed.data;

  return createImgUploadUrl({ imgs, prefix });
}

async function createImgUploadUrl({
  imgs,
  prefix,
}: ImgUploadInput): Promise<GetImgUploadUrlResult> {
  const [service, req] = await Promise.all([getStorageService(), request()]);

  const result = await Promise.all(
    imgs.map(img => {
      const ext = [...img.mimeType].toSpliced(0, 'image/'.length).join('');
      const fileName = `${crypto.randomUUID()}.${ext}`;

      return service.getSignedUploadUrl({
        key: prefix ? `${prefix}/${fileName}` : fileName,
        contentLength: img.contentLength,
        contentType: img.mimeType,
      });
    })
  );

  if (result.some(item => item.type === 'error'))
    return {
      type: 'error',
      payload: { message: 'Try to upload images again.' },
    };

  const decision = await ajUploadImg.protect(req, {
    action: 'upload-img',
    requested: imgs.length,
  });
  if (decision.isDenied()) handleDeniedInServerAction(decision);

  return {
    type: 'success',
    payload: (result as Extract<(typeof result)[number], { type: 'success' }>[]) // result can't be narrowed to success type, so we need to assert it
      .map(({ payload: { url } }) => ({ url })),
  };
}
