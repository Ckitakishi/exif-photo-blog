'use client';

import dynamic from 'next/dynamic';
import { useEditTitlesState } from './EditTitlesState';

const AdminEditTitlesPanel = dynamic(() => import('./AdminEditTitlesPanel'), {
  ssr: false,
});

export default function AdminEditTitlesPanelLoader() {
  const { isEditingTitles } = useEditTitlesState();

  if (!isEditingTitles) {
    return null;
  }

  return <AdminEditTitlesPanel />;
}
