import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';
import { useGroups } from '@/features/groups';

import type { Recipe, RecipeDraft } from './model';
import { RecipesContext, type RecipesStatus } from './recipesContext';
import { RecipesError, type RecipeImageChange, type RecipesService } from './services';

interface RecipesProviderProps {
  children: ReactNode;
  service: RecipesService;
}

export function RecipesProvider({ children, service }: RecipesProviderProps) {
  const { session } = useAuth();
  const { selectedGroup } = useGroups();
  const [recipes, setRecipes] = useState<readonly Recipe[]>([]);
  const [loadedGroupId, setLoadedGroupId] = useState<string | null>(null);
  const [status, setStatus] = useState<RecipesStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Recipe | null>(null);

  useEffect(() => {
    if (!selectedGroup) return;
    return service.observeRecipes(selectedGroup.id, {
      next: (nextRecipes) => {
        setLoadedGroupId(selectedGroup.id);
        setRecipes(nextRecipes);
        setStatus('ready');
        setError(null);
      },
      error: (observationError) => {
        setLoadedGroupId(selectedGroup.id);
        setRecipes([]);
        setStatus('error');
        setError(
          observationError instanceof Error
            ? observationError.message
            : 'Não foi possível carregar as receitas.',
        );
      },
    });
  }, [selectedGroup, service]);

  const save = useCallback(
    async (draft: RecipeDraft, recipe: Recipe | null, imageChange: RecipeImageChange) => {
      if (!selectedGroup || session.status !== 'authenticated') {
        throw new RecipesError('Selecione um grupo para salvar.', 'recipes/group-required');
      }
      setStatus('saving');
      setError(null);
      setWarning(null);
      setConflict(null);
      try {
        const result = await service.saveRecipe({
          groupId: selectedGroup.id,
          recipeId: recipe?.id,
          expectedRevision: recipe?.revision,
          authorId: session.profile.uid,
          authorName: session.profile.displayName,
          draft,
          previousImagePath: recipe?.image?.path,
          imageChange,
        });
        setStatus('ready');
        setWarning(result.warning ?? null);
        return result.recipeId;
      } catch (saveError) {
        setStatus('error');
        setError(
          saveError instanceof Error ? saveError.message : 'Não foi possível salvar a receita.',
        );
        setConflict(saveError instanceof RecipesError ? saveError.latest : null);
        throw saveError;
      }
    },
    [selectedGroup, service, session],
  );

  const remove = useCallback(
    async (recipe: Recipe) => {
      if (session.status !== 'authenticated') return;
      setStatus('saving');
      setError(null);
      setWarning(null);
      try {
        const result = await service.deleteRecipe(recipe, session.profile.uid);
        setStatus('ready');
        setWarning(result.warning ?? null);
      } catch (deleteError) {
        setStatus('error');
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : 'Não foi possível excluir a receita.',
        );
        throw deleteError;
      }
    },
    [service, session],
  );

  const value = useMemo(
    () => ({
      recipes: selectedGroup?.id === loadedGroupId ? recipes : [],
      status: selectedGroup && selectedGroup.id !== loadedGroupId ? ('loading' as const) : status,
      error,
      warning,
      conflict,
      save,
      remove,
      clearFeedback: () => {
        setError(null);
        setWarning(null);
        setConflict(null);
      },
    }),
    [conflict, error, loadedGroupId, recipes, remove, save, selectedGroup, status, warning],
  );

  return <RecipesContext value={value}>{children}</RecipesContext>;
}
