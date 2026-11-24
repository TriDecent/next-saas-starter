import type {
  CreateSignedDownloadUrlParams,
  CreateSignedUploadUrlParams,
  CreateSignedUrlResult,
  FileReturnType,
  GetFileQuery,
  GetFileResult,
  UploadFileInput,
  UploadFileResult,
} from './dtos';

export interface IStorage {
  downloadFile<T extends FileReturnType>(
    query: GetFileQuery<T>
  ): Promise<GetFileResult<T>>;

  uploadFile<T>(input: UploadFileInput<T>): Promise<UploadFileResult>;

  createSignedUploadUrl(
    params: CreateSignedUploadUrlParams
  ): Promise<CreateSignedUrlResult>;
  createSignedDownloadUrl(
    params: CreateSignedDownloadUrlParams
  ): Promise<CreateSignedUrlResult>;
}
