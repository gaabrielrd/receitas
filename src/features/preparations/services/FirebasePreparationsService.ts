import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  deleteDoc,
  type Firestore,
} from 'firebase/firestore';

import {
  canCompletePreparation,
  describePreparationChange,
  parsePreparation,
  PREPARATION_DOCUMENT_VERSION,
  type Preparation,
} from '../model';
import {
  PreparationsError,
  type PreparationsObserver,
  type PreparationsService,
} from './PreparationsService';

function translatedError(error: unknown) {
  if (error instanceof PreparationsError) return error;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : 'preparations/unknown';
  if (code.includes('permission-denied') || code.includes('unauthorized')) {
    return new PreparationsError(
      'Você não tem permissão para acessar esta sessão de preparo.',
      'preparations/permission',
    );
  }
  return new PreparationsError('Erro ao salvar ou carregar sessão de preparo.', code);
}

export class FirebasePreparationsService implements PreparationsService {
  private readonly database: Firestore;

  public constructor(database: Firestore) {
    this.database = database;
  }

  public observePreparations(groupId: string, observer: PreparationsObserver) {
    return onSnapshot(
      query(
        collection(this.database, 'groups', groupId, 'preparations'),
        orderBy('updatedAt', 'desc'),
      ),
      { includeMetadataChanges: true },
      (snapshot) => {
        observer.next(
          snapshot.docs
            .map((item): Preparation | null => {
              const parsed = parsePreparation(groupId, item.id, item.data());
              if (!parsed) return null;
              return {
                ...parsed,
                hasPendingWrites: item.metadata.hasPendingWrites,
                isFromCache: item.metadata.fromCache,
              };
            })
            .filter((item): item is Preparation => item !== null),
        );
      },
      (error) => observer.error(translatedError(error)),
    );
  }

  public observePreparation(
    groupId: string,
    preparationId: string,
    observer: {
      next(preparation: Preparation | null): void;
      error(error: PreparationsError): void;
    },
  ) {
    return onSnapshot(
      doc(this.database, 'groups', groupId, 'preparations', preparationId),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!snapshot.exists()) {
          observer.next(null);
          return;
        }
        const parsed = parsePreparation(groupId, snapshot.id, snapshot.data());
        if (!parsed) {
          observer.next(null);
          return;
        }
        const prep: Preparation = {
          ...parsed,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
          isFromCache: snapshot.metadata.fromCache,
        };
        observer.next(prep);
      },
      (error) => observer.error(translatedError(error)),
    );
  }

  public async savePreparation(
    preparation: Preparation,
    basePreparation?: Preparation,
  ): Promise<void> {
    try {
      const docRef = doc(
        this.database,
        'groups',
        preparation.groupId,
        'preparations',
        preparation.id,
      );

      const data = {
        version: PREPARATION_DOCUMENT_VERSION,
        snapshot: preparation.snapshot,
        status: preparation.status,
        checkedIngredients: preparation.checkedIngredients,
        checkedSteps: preparation.checkedSteps,
        startedBy: preparation.startedBy,
        completedBy: preparation.completedBy,
        lastUpdatedBy: preparation.lastUpdatedBy ?? null,
        createdAt: preparation.createdAt,
        updatedAt: preparation.updatedAt,
      };

      if (!basePreparation) {
        await setDoc(docRef, data);
        return;
      }

      const change = describePreparationChange(basePreparation, preparation);
      const eventPatch = {
        lastUpdatedBy: preparation.lastUpdatedBy ?? null,
        updatedAt: preparation.updatedAt,
      };

      if (change.type === 'ingredient') {
        await updateDoc(docRef, {
          checkedIngredients: change.checked
            ? arrayUnion(change.itemId)
            : arrayRemove(change.itemId),
          ...eventPatch,
        });
        return;
      }

      if (change.type === 'step') {
        await updateDoc(docRef, {
          checkedSteps: change.checked ? arrayUnion(change.itemId) : arrayRemove(change.itemId),
          ...eventPatch,
        });
        return;
      }

      if (change.type === 'reopen') {
        await updateDoc(docRef, {
          status: 'active',
          completedBy: null,
          ...eventPatch,
        });
        return;
      }

      await runTransaction(this.database, async (transaction) => {
        const snapshot = await transaction.get(docRef);
        const current = snapshot.exists()
          ? parsePreparation(preparation.groupId, preparation.id, snapshot.data())
          : null;
        if (!current) {
          throw new PreparationsError(
            'A sessão de preparo não está mais disponível.',
            'preparations/not-found',
          );
        }
        if (!canCompletePreparation(current)) {
          throw new PreparationsError(
            'Outro participante deixou itens pendentes. Revise a sessão antes de concluir.',
            'preparations/pending-items',
          );
        }
        transaction.update(docRef, {
          status: 'completed',
          completedBy: preparation.completedBy,
          ...eventPatch,
        });
      });
    } catch (error) {
      throw translatedError(error);
    }
  }

  public async deletePreparation(preparationId: string, groupId: string): Promise<void> {
    try {
      await deleteDoc(doc(this.database, 'groups', groupId, 'preparations', preparationId));
    } catch (error) {
      throw translatedError(error);
    }
  }
}
