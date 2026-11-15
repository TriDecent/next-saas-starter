import type {
  FileReturnType,
  GetFileQuery,
  GetFileResult,
  GetSignedUrlParams,
  GetSignedUrlResult,
  UploadFileInput,
  UploadFileResult,
} from './dtos';

export interface IStorage {
  downloadFile<T extends FileReturnType>(
    query: GetFileQuery<T>
  ): Promise<GetFileResult<T>>;

  uploadFile<T>(input: UploadFileInput<T>): Promise<UploadFileResult>;

  getSignedUploadUrl(params: GetSignedUrlParams): Promise<GetSignedUrlResult>;
}
