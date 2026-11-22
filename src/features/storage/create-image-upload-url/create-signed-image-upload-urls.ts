import type { IStorage } from '../IStorage';
import type { ImgUploadInput } from './schema';

type SignedImageUpload = { key: string; url: string };

export async function createSignedImageUploadUrls({
  storage,
  images,
  prefix,
}: {
  storage: IStorage;
  images: ImgUploadInput['images'];
  prefix?: string;
}): Promise<SignedImageUpload[]> {
  return Promise.all(
    images.map(async image => {
      const extension = image.mimeType.slice('image/'.length);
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
