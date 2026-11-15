import type {
  FileReturnType,
  GetFileQuery,
  GetFileResult,
  UploadFileInput,
  UploadFileResult,
} from './dtos';

export interface IStorage {
  getFile<T extends FileReturnType>(
    query: GetFileQuery<T>
  ): Promise<GetFileResult<T>>;

  uploadFile<T>(input: UploadFileInput<T>): Promise<UploadFileResult>;
}
