'use client';

import dynamic from 'next/dynamic';
import { ComponentProps, useEffect, useState } from 'react';
import { useAppState } from '@/app/AppState';
import type CommandKClient from './CommandKClient';

const CommandKClientDynamic = dynamic(() => import('./CommandKClient'), {
  ssr: false,
});

export default function CommandKLoader(
  props: ComponentProps<typeof CommandKClient>,
) {
  const { isCommandKOpen, setIsCommandKOpen } = useAppState();
  const [hasOpened, setHasOpened] = useState(false);

  if (isCommandKOpen && !hasOpened) {
    setHasOpened(true);
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCommandKOpen?.((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [setIsCommandKOpen]);

  if (!hasOpened && !isCommandKOpen) {
    return null;
  }

  return <CommandKClientDynamic {...props} />;
}
