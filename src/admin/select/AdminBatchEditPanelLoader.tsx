'use client';

import dynamic from 'next/dynamic';
import { ComponentProps } from 'react';
import { useSelectPhotosState } from './SelectPhotosState';
import type AdminBatchEditPanelClient from './AdminBatchEditPanelClient';

const AdminBatchEditPanelClientDynamic = dynamic(
  () => import('./AdminBatchEditPanelClient'),
  { ssr: false },
);

export default function AdminBatchEditPanelLoader(
  props: ComponentProps<typeof AdminBatchEditPanelClient>,
) {
  const { isSelectingPhotos } = useSelectPhotosState();

  if (!isSelectingPhotos) {
    return null;
  }

  return <AdminBatchEditPanelClientDynamic {...props} />;
}
