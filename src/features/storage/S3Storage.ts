import type { IBaseExecutor } from '@/infrastructure/executors';
import { getErrorMessage } from '@/shared/utils';
import {
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';
import { ReadableStream } from 'stream/web';
import type {
  CreateSignedUploadUrlParams,
  CreateSignedUrlResult,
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
  config: S3StorageConfig;
};

type S3StorageConfig = {
  bucket: string;
  signedUrlExpiresInSeconds: {
    upload: number;
    download: number;
  };
};

export class S3Storage implements IStorage {
  private readonly _client: S3StorageDependencies['client'];
  private readonly _executor: S3StorageDependencies['executor'];
  private readonly _config: S3StorageDependencies['config'];

  constructor({ client, executor, config }: S3StorageDependencies) {
    this._client = client;
    this._executor = executor;
    this._config = config;
  }

  createSignedDownloadUrl(params: {
    key: string;
  }): Promise<CreateSignedUrlResult> {
    return this._executor.runSafely(async () => {
      const url = await getSignedUrl(
        this._client,
        new GetObjectCommand({
          Bucket: this._config.bucket,
          Key: params.key,
        }),
        { expiresIn: this._config.signedUrlExpiresInSeconds.download }
      );

      return { url };
    }, this.handleError);
  }

  createSignedUploadUrl(
    params: CreateSignedUploadUrlParams
  ): Promise<CreateSignedUrlResult> {
    return this._executor.runSafely(async () => {
      const url = await getSignedUrl(
        this._client,
        new PutObjectCommand({
          Bucket: this._config.bucket,
          Key: params.key,
          ContentType: params.contentType,
          ContentLength: params.contentLength,
        }),
        { expiresIn: this._config.signedUrlExpiresInSeconds.upload }
      );

      return { url };
    }, this.handleError);
  }

  uploadFile<T>(input: UploadFileInput<T>): Promise<UploadFileResult> {
    return this._executor.runSafely(async () => {
      const upload = new Upload({
        client: this._client,
        params: {
          Bucket: this._config.bucket,
          Key: input.key,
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

  downloadFile(query: GetFileQuery<'string'>): Promise<GetFileResult<'string'>>;
  downloadFile(
    query: GetFileQuery<'readableStream'>
  ): Promise<GetFileResult<'readableStream'>>;
  downloadFile(
    query: GetFileQuery<FileReturnType>
  ): Promise<GetFileResult<FileReturnType>> {
    return this._executor.runSafely(async () => {
      const response = await this._client.send(
        new GetObjectCommand({
          Bucket: this._config.bucket,
          Key: query.key,
          IfNoneMatch: '*',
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
