import { createContext, useContext } from 'react';

import type { ToastMessage } from '@/shared/components';
import type { Preparation, PreparationSnapshotIngredient, PreparationSnapshotStep } from './model';

export type PreparationsStatus = 'loading' | 'ready' | 'error' | 'saving';

export interface PreparationsContextType {
  preparations: readonly Preparation[];
  toasts: readonly ToastMessage[];
  status: PreparationsStatus;
  error: string | null;
  warning: string | null;
  start: (recipe: {
    id: string;
    name: string;
    servings: number | null;
    ingredients: readonly PreparationSnapshotIngredient[];
    steps: readonly PreparationSnapshotStep[];
  }) => Promise<string>;
  toggleIngredient: (preparation: Preparation, ingredientId: string) => Promise<void>;
  toggleStep: (preparation: Preparation, stepId: string) => Promise<void>;
  complete: (preparation: Preparation) => Promise<void>;
  reopen: (preparation: Preparation) => Promise<void>;
  dismissToast: (id: string) => void;
  clearFeedback: () => void;
}

export const PreparationsContext = createContext<PreparationsContextType | null>(null);

export function usePreparations() {
  const context = useContext(PreparationsContext);
  if (!context) {
    throw new Error('usePreparations deve ser usado dentro de um PreparationsProvider');
  }
  return context;
}
