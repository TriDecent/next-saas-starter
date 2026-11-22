import type { ImageUploadInput } from '@/features/storage/create-image-upload-url';
import type { Feedback } from '@/generated/prisma/client';
import type { ServiceResult } from '@/shared/types';

export type MessageError = { message: string };

export type SubmitFeedbackResult = ServiceResult<Feedback, MessageError>;

export type CreateFeedbackImageUploadUrlsInput = {
  images: ImageUploadInput['images'];
};

export type CreateFeedbackImageUploadUrlsResult = ServiceResult<
  { key: string; url: string }[],
  MessageError
>;
