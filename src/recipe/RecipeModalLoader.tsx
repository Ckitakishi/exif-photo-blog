'use client';

import dynamic from 'next/dynamic';
import { useAppState } from '@/app/AppState';

const RecipeModal = dynamic(() => import('./RecipeModal'), { ssr: false });

export default function RecipeModalLoader() {
  const { recipeModalProps } = useAppState();

  if (!recipeModalProps) {
    return null;
  }

  return <RecipeModal />;
}
