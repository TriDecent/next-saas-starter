import type { CreateFeedbackInput } from '../repo';
import type {
  CreateFeedbackImageUploadUrlsInput,
  CreateFeedbackImageUploadUrlsResult,
  SubmitFeedbackResult,
} from './feedback-dtos';

export interface IFeedbackService {
  submitFeedback(input: CreateFeedbackInput): Promise<SubmitFeedbackResult>;
  createImageUploadUrls(
    input: CreateFeedbackImageUploadUrlsInput
  ): Promise<CreateFeedbackImageUploadUrlsResult>;
}
