import type { Feedback } from '@/generated/prisma/client';
import type { ImgUploadInput } from '@/features/storage/create-image-upload-url';
import type { ServiceResult } from '@/shared/types';

export type MessageError = { message: string };

export type SubmitFeedbackResult = ServiceResult<Feedback, MessageError>;

export type CreateFeedbackImageUploadUrlsInput = {
  images: ImgUploadInput['images'];
};

export type CreateFeedbackImageUploadUrlsResult = ServiceResult<
  { key: string; url: string }[],
  MessageError
>;
