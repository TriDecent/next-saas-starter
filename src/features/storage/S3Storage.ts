import type { IBaseExecutor } from '@/infrastructure/executors';
import { getErrorMessage } from '@/shared/utils';
import { GetObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { ReadableStream } from 'stream/web';

import { Upload } from '@aws-sdk/lib-storage';
import { Readable } from 'stream';
import type {
  FileReturnType,
  GetFileQuery,
  GetFileResult,
  ProgressUpdate,
  UploadFileInput,
  UploadFileResult,
} from './dtos';
import type { IStorage } from './IStorage';

type S3StorageDependencies = {
  client: S3Client;
  executor: IBaseExecutor;
  bucket: string;
};

export class S3Storage implements IStorage {
  private readonly _client: S3StorageDependencies['client'];
  private readonly _executor: S3StorageDependencies['executor'];
  private readonly _bucket: S3StorageDependencies['bucket'];

  constructor({ client, executor, bucket }: S3StorageDependencies) {
    this._client = client;
    this._executor = executor;
    this._bucket = bucket;
  }

  uploadFile<T>(input: UploadFileInput<T>): Promise<UploadFileResult> {
    return this._executor.runSafely(async () => {
      const upload = new Upload({
        client: this._client,
        params: {
          Bucket: this._bucket,
          Key: input.fileName,
          Body: Readable.from(input.content),
          ContentType: input.contentType,
          ContentLength: input.contentLength,
          IfNoneMatch: '*',
        },
      });

      upload.on('httpUploadProgress', progress =>
        input.onProgressUpdate?.(progress)
      );

      await upload.done();
    }, this.handleError);
  }

  getFile(query: GetFileQuery<'string'>): Promise<GetFileResult<'string'>>;
  getFile(
    query: GetFileQuery<'readableStream'>
  ): Promise<GetFileResult<'readableStream'>>;
  getFile(
    query: GetFileQuery<FileReturnType>
  ): Promise<GetFileResult<FileReturnType>> {
    return this._executor.runSafely(async () => {
      const response = await this._client.send(
        new GetObjectCommand({
          Bucket: this._bucket,
          Key: query.fileName,
        })
      );

      if (!response.Body) return null;

      switch (query.returnType) {
        case 'readableStream': {
          const responseStream = response.Body.transformToWebStream();

          return {
            content: query.onProgressUpdate
              ? ReadableStream.from(
                  trackStreamProgress({
                    source: responseStream,
                    onProgress: query.onProgressUpdate,
                    totalBytes: response.ContentLength,
                  })
                )
              : (responseStream as ReadableStream),
          };
        }
        case 'string':
          return { content: await response.Body.transformToString() };
      }
    }, this.handleError);

    async function* trackStreamProgress({
      source,
      totalBytes,
      onProgress,
    }: CreateProgressUpdateStream): AsyncGenerator<Uint8Array> {
      let loaded = 0;

      for await (const chunk of source) {
        loaded += chunk.byteLength;
        onProgress({ loaded, total: totalBytes });

        yield chunk;
      }
    }
  }

  private handleError(error: unknown): { message: string } {
    return { message: getErrorMessage(error) };
  }
}

type CreateProgressUpdateStream = {
  source: AsyncIterable<Uint8Array>;
  totalBytes?: number;
  onProgress: (progress: ProgressUpdate) => void;
};
