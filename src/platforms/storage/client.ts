import { CURRENT_STORAGE } from '@/app/config';
import {
  PATH_API_PRESIGNED_URL,
  PATH_API_VERCEL_BLOB_UPLOAD,
} from '@/app/path';
import { generateNanoid } from '@/utility/nanoid';
import { removeUrlProtocol } from '@/utility/url';

// Kept free of server storage SDKs (`@aws-sdk/client-s3`, `@vercel/blob`)
// so client bundles never pull in Node/S3 dependencies

export type StorageType =
  'vercel-blob' |
  'aws-s3' |
  'cloudflare-r2' |
  'minio';

export type ClientUploadOptions = {
  onProgress?: (loaded: number, total: number) => void
  abortSignal?: AbortSignal
};

const CLOUDFLARE_R2_PUBLIC_DOMAIN =
  removeUrlProtocol(process.env.NEXT_PUBLIC_CLOUDFLARE_R2_PUBLIC_DOMAIN) ?? '';
const CLOUDFLARE_R2_BASE_URL_PUBLIC = CLOUDFLARE_R2_PUBLIC_DOMAIN
  ? `https://${CLOUDFLARE_R2_PUBLIC_DOMAIN}`
  : undefined;

const AWS_S3_BUCKET = process.env.NEXT_PUBLIC_AWS_S3_BUCKET ?? '';
const AWS_S3_REGION = process.env.NEXT_PUBLIC_AWS_S3_REGION ?? '';
const AWS_S3_BASE_URL = AWS_S3_BUCKET && AWS_S3_REGION
  ? `https://${AWS_S3_BUCKET}.s3.${AWS_S3_REGION}.amazonaws.com`
  : undefined;

const MINIO_BUCKET = process.env.NEXT_PUBLIC_MINIO_BUCKET ?? '';
const MINIO_DOMAIN = process.env.NEXT_PUBLIC_MINIO_DOMAIN ?? '';
const MINIO_PORT = process.env.NEXT_PUBLIC_MINIO_PORT ?? '';
const MINIO_DISABLE_SSL = process.env.NEXT_PUBLIC_MINIO_DISABLE_SSL === '1';
const MINIO_PROTOCOL = MINIO_DISABLE_SSL ? 'http' : 'https';
const MINIO_ENDPOINT = MINIO_BUCKET && MINIO_DOMAIN
  ? `${MINIO_PROTOCOL}://${MINIO_DOMAIN}${MINIO_PORT ? `:${MINIO_PORT}` : ''}`
  : undefined;
const MINIO_BASE_URL = MINIO_ENDPOINT
  ? `${MINIO_ENDPOINT}/${MINIO_BUCKET}`
  : undefined;

// Multipart retries failed chunks but costs extra operations,
// so it's reserved for large originals
const MULTIPART_UPLOAD_THRESHOLD_IN_BYTES = 25_000_000;

export const generateStorageId = () => generateNanoid(16);

export const generateFileNameWithId = (prefix: string) =>
  `${prefix}-${generateStorageId()}`;

export const labelForStorage = (type: StorageType): string => {
  switch (type) {
    case 'vercel-blob': return 'Vercel Blob';
    case 'cloudflare-r2': return 'Cloudflare R2';
    case 'aws-s3': return 'AWS S3';
    case 'minio': return 'MinIO';
  }
};

const baseUrlForClientUpload = (type: StorageType) => {
  switch (type) {
    case 'cloudflare-r2': return CLOUDFLARE_R2_BASE_URL_PUBLIC;
    case 'aws-s3': return AWS_S3_BASE_URL;
    case 'minio': return MINIO_BASE_URL;
    default: return undefined;
  }
};

export const vercelBlobUploadFromClient = async (
  file: File | Blob,
  fileName: string,
  options?: ClientUploadOptions,
): Promise<string> => {
  const { upload } = await import('@vercel/blob/client');
  return upload(
    fileName,
    file, {
      access: 'public',
      handleUploadUrl: PATH_API_VERCEL_BLOB_UPLOAD,
      multipart: file.size > MULTIPART_UPLOAD_THRESHOLD_IN_BYTES,
      abortSignal: options?.abortSignal,
      onUploadProgress: options?.onProgress
        ? ({ loaded, total }) => options.onProgress?.(loaded, total)
        : undefined,
    },
  )
    .then(({ url }) => url);
};

const putBlobWithProgress = (
  url: string,
  file: File | Blob,
  {
    onProgress,
    abortSignal,
  }: ClientUploadOptions = {},
) =>
  new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) {
        onProgress?.(event.loaded, event.total);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.onabort = () =>
      reject(new DOMException('The operation was aborted.', 'AbortError'));

    if (abortSignal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
      return;
    }
    const onAbort = () => xhr.abort();
    abortSignal?.addEventListener('abort', onAbort);
    xhr.onloadend = () => abortSignal?.removeEventListener('abort', onAbort);
    xhr.send(file);
  });

export const uploadFromClientViaPresignedUrl = async (
  file: File | Blob,
  fileName: string,
  options?: ClientUploadOptions,
) => {
  const url = await fetch(
    `${PATH_API_PRESIGNED_URL}/${fileName}`,
    { signal: options?.abortSignal },
  )
    .then((response) => response.text());

  await putBlobWithProgress(url, file, options);

  return `${baseUrlForClientUpload(CURRENT_STORAGE)}/${fileName}`;
};

export const uploadFileFromClient = async (
  file: File | Blob,
  _fileName: string,
  extension: string,
  addRandomSuffix = true,
  options?: ClientUploadOptions,
) => {
  const fileName = addRandomSuffix
    ? `${_fileName}-${generateStorageId()}.${extension}`
    : `${_fileName}.${extension}`;

  return (
    CURRENT_STORAGE === 'cloudflare-r2' ||
    CURRENT_STORAGE === 'aws-s3' ||
    CURRENT_STORAGE === 'minio'
  )
    ? uploadFromClientViaPresignedUrl(file, fileName, options)
    : vercelBlobUploadFromClient(file, fileName, options);
};
