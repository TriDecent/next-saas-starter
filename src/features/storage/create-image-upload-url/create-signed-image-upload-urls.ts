import type { IStorage } from '../IStorage';
import type { ImageUploadInput } from './schema';

type SignedImageUpload = { key: string; url: string };

export async function createSignedImageUploadUrls({
  storage,
  images,
  prefix,
}: {
  storage: IStorage;
  images: ImageUploadInput['images'];
  prefix?: string;
}): Promise<SignedImageUpload[]> {
  return Promise.all(
    images.map(async image => {
      const extension = getImageExtensionFromMimeType(image.mimeType);
      const fileName = `${crypto.randomUUID()}.${extension}`;
      const key = prefix ? `${prefix}/${fileName}` : fileName;

      const result = await storage.createSignedUploadUrl({
        key,
        contentLength: image.contentLength,
        contentType: image.mimeType,
      });

      if (result.type === 'error')
        throw new Error('Try to upload images again.');

      return { ...result.payload, key };
    })
  );
}

export function getImageExtensionFromMimeType(
  mimeType: ImageUploadInput['images'][number]['mimeType']
): string {
  return mimeType.slice('image/'.length);
}
