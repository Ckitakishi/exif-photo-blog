import {
  ClientUploadOptions,
  uploadFileFromClient,
} from '@/platforms/storage/client';
import { PREFIX_PHOTO } from './optimized';

const PREFIX_UPLOAD = 'upload';

const EXTENSION_DEFAULT = 'jpg';

export const uploadTempPhotoFromClient = (
  file: File | Blob,
  extension = EXTENSION_DEFAULT,
  options?: ClientUploadOptions,
) =>
  uploadFileFromClient(file, PREFIX_UPLOAD, extension, true, options);

export const uploadPhotoFromClient = (
  file: File | Blob,
  extension = EXTENSION_DEFAULT,
  options?: ClientUploadOptions,
) =>
  uploadFileFromClient(file, PREFIX_PHOTO, extension, true, options);
