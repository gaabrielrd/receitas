import { createContext, use } from 'react';

import type { Recipe, RecipeDraft } from './model';
import type { RecipeImageChange } from './services';

export type RecipesStatus = 'loading' | 'ready' | 'saving' | 'error';

export interface RecipesContextValue {
  recipes: readonly Recipe[];
  status: RecipesStatus;
  error: string | null;
  warning: string | null;
  conflict: Recipe | null;
  save: (draft: RecipeDraft, recipe: Recipe | null, image: RecipeImageChange) => Promise<string>;
  remove: (recipe: Recipe) => Promise<void>;
  clearFeedback: () => void;
}

export const RecipesContext = createContext<RecipesContextValue | null>(null);

export function useRecipes() {
  const context = use(RecipesContext);
  if (!context) throw new Error('useRecipes deve ser usado dentro de RecipesProvider.');
  return context;
}
