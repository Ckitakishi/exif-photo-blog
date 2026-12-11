'use client';

import dynamic from 'next/dynamic';
import { useAppState } from '@/app/AppState';
import { useUploadState } from './UploadState';

const AdminUploadPanel = dynamic(() => import('./AdminUploadPanel'), {
  ssr: false,
});

export default function AdminUploadPanelLoader({
  shouldResize,
}: {
  shouldResize: boolean
}) {
  const { isUserSignedIn, isUserSignedInEager } = useAppState();
  const {
    uploadState: {
      isUploading,
      uploadError,
    },
  } = useUploadState();

  if (
    !isUserSignedInEager &&
    !isUserSignedIn &&
    !isUploading &&
    !uploadError
  ) {
    return null;
  }

  return <AdminUploadPanel shouldResize={shouldResize} />;
}
