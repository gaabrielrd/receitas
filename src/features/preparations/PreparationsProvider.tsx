import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';
import { useGroups } from '@/features/groups';

import type { ToastMessage } from '@/shared/components';

import {
  startPreparation,
  toggleIngredient as toggleIngredientModel,
  toggleStep as toggleStepModel,
  completePreparation,
  reopenPreparation,
  detectRemoteAction,
  type Preparation,
  type PreparationSnapshotIngredient,
  type PreparationSnapshotStep,
} from './model';
import { PreparationsContext, type PreparationsStatus } from './preparationsContext';
import { PreparationsError, type PreparationsService } from './services';

interface PreparationsProviderProps {
  children: ReactNode;
  service: PreparationsService;
}

export function PreparationsProvider({ children, service }: PreparationsProviderProps) {
  const { session } = useAuth();
  const { selectedGroup } = useGroups();
  const [preparations, setPreparations] = useState<readonly Preparation[]>([]);
  const [toasts, setToasts] = useState<readonly ToastMessage[]>([]);
  const [loadedGroupId, setLoadedGroupId] = useState<string | null>(null);
  const [status, setStatus] = useState<PreparationsStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const currentUserId = session.status === 'authenticated' ? session.profile.uid : '';

  useEffect(() => {
    if (!selectedGroup) return;
    return service.observePreparations(selectedGroup.id, {
      next: (nextPreparations) => {
        setLoadedGroupId(selectedGroup.id);
        setPreparations((prevPreparations) => {
          // Detect remote action for active preparations
          if (currentUserId) {
            for (const nextPrep of nextPreparations) {
              const prevPrep = prevPreparations.find((p) => p.id === nextPrep.id);
              const remoteAction = detectRemoteAction(prevPrep, nextPrep, currentUserId);
              if (remoteAction) {
                const toast: ToastMessage = {
                  id: crypto.randomUUID(),
                  authorName: remoteAction.authorName,
                  action: remoteAction.action,
                  at: remoteAction.at,
                };
                setToasts((currentToasts) => [...currentToasts, toast]);
              }
            }
          }
          return nextPreparations;
        });
        setStatus('ready');
        setError(null);
      },
      error: (observationError) => {
        setLoadedGroupId(selectedGroup.id);
        setPreparations([]);
        setStatus('error');
        setError(
          observationError instanceof Error
            ? observationError.message
            : 'Não foi possível carregar as sessões de preparo.',
        );
      },
    });
  }, [selectedGroup, service, currentUserId]);

  const start = useCallback(
    async (recipe: {
      id: string;
      name: string;
      servings: number | null;
      ingredients: readonly PreparationSnapshotIngredient[];
      steps: readonly PreparationSnapshotStep[];
    }) => {
      if (!selectedGroup || session.status !== 'authenticated') {
        throw new PreparationsError(
          'Selecione um grupo para iniciar o preparo.',
          'preparations/group-required',
        );
      }

      const existingActive = preparations.find(
        (p) =>
          p.groupId === selectedGroup.id &&
          p.snapshot.recipeId === recipe.id &&
          p.status === 'active',
      );

      if (existingActive) {
        setStatus('ready');
        return existingActive.id;
      }

      setStatus('saving');
      setError(null);

      const id = crypto.randomUUID();
      const preparation = startPreparation(
        id,
        selectedGroup.id,
        recipe,
        session.profile.uid,
        session.profile.displayName,
      );

      try {
        await service.savePreparation(preparation);
        setStatus('ready');
        return id;
      } catch (saveError) {
        setStatus('error');
        setError(
          saveError instanceof Error ? saveError.message : 'Não foi possível iniciar o preparo.',
        );
        throw saveError;
      }
    },
    [preparations, selectedGroup, service, session],
  );

  const toggleIngredient = useCallback(
    async (preparation: Preparation, ingredientId: string) => {
      const authorId = session.status === 'authenticated' ? session.profile.uid : undefined;
      const authorName =
        session.status === 'authenticated' ? session.profile.displayName : undefined;
      const updated = toggleIngredientModel(preparation, ingredientId, authorId, authorName);
      if (updated === preparation) return; // No change

      try {
        await service.savePreparation(updated, preparation);
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Não foi possível atualizar o ingrediente.',
        );
        throw saveError;
      }
    },
    [service, session],
  );

  const toggleStep = useCallback(
    async (preparation: Preparation, stepId: string) => {
      const authorId = session.status === 'authenticated' ? session.profile.uid : undefined;
      const authorName =
        session.status === 'authenticated' ? session.profile.displayName : undefined;
      const updated = toggleStepModel(preparation, stepId, authorId, authorName);
      if (updated === preparation) return; // No change

      try {
        await service.savePreparation(updated, preparation);
      } catch (saveError) {
        setError(
          saveError instanceof Error ? saveError.message : 'Não foi possível atualizar a etapa.',
        );
        throw saveError;
      }
    },
    [service, session],
  );

  const complete = useCallback(
    async (preparation: Preparation) => {
      if (session.status !== 'authenticated') return;
      try {
        const updated = completePreparation(
          preparation,
          session.profile.uid,
          session.profile.displayName,
        );
        await service.savePreparation(updated, preparation);
      } catch (saveError) {
        setError(
          saveError instanceof Error ? saveError.message : 'Não foi possível concluir a sessão.',
        );
        throw saveError;
      }
    },
    [service, session],
  );

  const reopen = useCallback(
    async (preparation: Preparation) => {
      const authorId = session.status === 'authenticated' ? session.profile.uid : undefined;
      const authorName =
        session.status === 'authenticated' ? session.profile.displayName : undefined;
      try {
        const updated = reopenPreparation(preparation, authorId, authorName);
        await service.savePreparation(updated, preparation);
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : 'Não foi reabrir a sessão.');
        throw saveError;
      }
    },
    [service, session],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      preparations: selectedGroup?.id === loadedGroupId ? preparations : [],
      toasts,
      status: selectedGroup && selectedGroup.id !== loadedGroupId ? ('loading' as const) : status,
      error,
      warning,
      start,
      toggleIngredient,
      toggleStep,
      complete,
      reopen,
      dismissToast,
      clearFeedback: () => {
        setError(null);
        setWarning(null);
      },
    }),
    [
      error,
      loadedGroupId,
      preparations,
      toasts,
      start,
      toggleIngredient,
      toggleStep,
      complete,
      reopen,
      dismissToast,
      selectedGroup,
      status,
      warning,
    ],
  );

  return <PreparationsContext value={value}>{children}</PreparationsContext>;
}
