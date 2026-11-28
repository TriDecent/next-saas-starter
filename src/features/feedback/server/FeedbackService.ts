import type { IStorage } from '@/features/storage';
import { createSignedImageUploadUrls } from '@/features/storage/create-image-upload-url';
import type { IBaseExecutor } from '@/infrastructure/executors';
import { R2_PREFIX } from '@/shared/constants';
import { getErrorMessage } from '@/shared/utils';
import type { CreateFeedbackInput, IFeedbackRepository } from '../repo';
import type {
  CreateFeedbackImageUploadUrlsInput,
  CreateFeedbackImageUploadUrlsResult,
  MessageError,
  SubmitFeedbackResult,
} from './feedback-dtos';
import type { IFeedbackService } from './IFeedbackService';

type FeedbackServiceDependencies = {
  repo: IFeedbackRepository;
  storage: IStorage;
  executor: IBaseExecutor;
};

export class FeedbackService implements IFeedbackService {
  private readonly _repo: IFeedbackRepository;
  private readonly _storage: IStorage;
  private readonly _executor: IBaseExecutor;

  constructor({ repo, storage, executor }: FeedbackServiceDependencies) {
    this._repo = repo;
    this._storage = storage;
    this._executor = executor;
  }

  submitFeedback(input: CreateFeedbackInput): Promise<SubmitFeedbackResult> {
    return this._executor.runSafely(
      () => this._repo.create(input),
      this.handleError
    );
  }

  createImageUploadUrls(
    input: CreateFeedbackImageUploadUrlsInput
  ): Promise<CreateFeedbackImageUploadUrlsResult> {
    return this._executor.runSafely(
      () =>
        createSignedImageUploadUrls({
          storage: this._storage,
          images: input.images,
          prefix: encodeURI(
            `${R2_PREFIX.feedbackImages}/${new Date().toISOString()}`
          ),
        }),
      this.handleError
    );
  }

  private handleError(error: unknown): MessageError {
    return { message: getErrorMessage(error) };
  }
}
