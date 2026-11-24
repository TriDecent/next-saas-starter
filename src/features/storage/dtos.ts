import type { ServiceResult } from '@/shared/types';
import type { ReadableStream } from 'node:stream/web';

export type ProgressUpdate = {
  loaded?: number;
  total?: number;
};

type FileContentByType = {
  string: string;
  readableStream: ReadableStream;
};

export type FileReturnType = keyof FileContentByType;

type FileReturn<K extends FileReturnType> = {
  content: FileContentByType[K];
};

export type GetFileQuery<T extends FileReturnType> = {
  key: string;
  returnType: T;
  onProgressUpdate?: (progress: ProgressUpdate) => void;
};

export type GetFileResult<T extends FileReturnType> = ServiceResult<
  FileReturn<T> | null,
  { message: string }
>;

export type UploadFileInput<T> = {
  key: string;
  contentType?: string;
  contentLength?: number;
  content: Iterable<T> | AsyncIterable<T>;
  onProgressUpdate?: (progress: ProgressUpdate) => void;
};

export type UploadFileResult = ServiceResult<void, { message: string }>;

export type CreateSignedUploadUrlParams = {
  key: string;
  contentType: string;
  contentLength: number;
};
export type CreateSignedUrlResult = ServiceResult<
  { url: string },
  { message: string }
>;

export type CreateSignedDownloadUrlParams = {
  key: string;
};
