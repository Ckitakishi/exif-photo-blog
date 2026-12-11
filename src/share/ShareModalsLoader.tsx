'use client';

import dynamic from 'next/dynamic';
import { useAppState } from '@/app/AppState';

const ShareModals = dynamic(() => import('./ShareModals'), { ssr: false });

export default function ShareModalsLoader() {
  const { shareModalProps } = useAppState();

  if (!shareModalProps?.photo && !shareModalProps?.photos) {
    return null;
  }

  return <ShareModals />;
}
