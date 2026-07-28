import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';
import { useGroups } from '@/features/groups';

import {
  startPreparation,
  toggleIngredient as toggleIngredientModel,
  toggleStep as toggleStepModel,
  completePreparation,
  reopenPreparation,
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
  const [loadedGroupId, setLoadedGroupId] = useState<string | null>(null);
  const [status, setStatus] = useState<PreparationsStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedGroup) return;
    return service.observePreparations(selectedGroup.id, {
      next: (nextPreparations) => {
        setLoadedGroupId(selectedGroup.id);
        setPreparations(nextPreparations);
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
  }, [selectedGroup, service]);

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
    [selectedGroup, service, session],
  );

  const toggleIngredient = useCallback(
    async (preparation: Preparation, ingredientId: string) => {
      const updated = toggleIngredientModel(preparation, ingredientId);
      if (updated === preparation) return; // No change

      try {
        await service.savePreparation(updated);
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Não foi possível atualizar o ingrediente.',
        );
        throw saveError;
      }
    },
    [service],
  );

  const toggleStep = useCallback(
    async (preparation: Preparation, stepId: string) => {
      const updated = toggleStepModel(preparation, stepId);
      if (updated === preparation) return; // No change

      try {
        await service.savePreparation(updated);
      } catch (saveError) {
        setError(
          saveError instanceof Error ? saveError.message : 'Não foi possível atualizar a etapa.',
        );
        throw saveError;
      }
    },
    [service],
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
        await service.savePreparation(updated);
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
      try {
        const updated = reopenPreparation(preparation);
        await service.savePreparation(updated);
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : 'Não foi reabrir a sessão.');
        throw saveError;
      }
    },
    [service],
  );

  const value = useMemo(
    () => ({
      preparations: selectedGroup?.id === loadedGroupId ? preparations : [],
      status: selectedGroup && selectedGroup.id !== loadedGroupId ? ('loading' as const) : status,
      error,
      warning,
      start,
      toggleIngredient,
      toggleStep,
      complete,
      reopen,
      clearFeedback: () => {
        setError(null);
        setWarning(null);
      },
    }),
    [
      error,
      loadedGroupId,
      preparations,
      start,
      toggleIngredient,
      toggleStep,
      complete,
      reopen,
      selectedGroup,
      status,
      warning,
    ],
  );

  return <PreparationsContext value={value}>{children}</PreparationsContext>;
}
