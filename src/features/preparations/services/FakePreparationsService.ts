import type { Preparation } from '../model';
import {
  PreparationsError,
  type PreparationsObserver,
  type PreparationsService,
} from './PreparationsService';

export class FakePreparationsService implements PreparationsService {
  private preparations: Preparation[];
  private groupObservers = new Set<{ groupId: string; observer: PreparationsObserver }>();
  private docObservers = new Set<{
    groupId: string;
    preparationId: string;
    observer: {
      next(preparation: Preparation | null): void;
      error(error: PreparationsError): void;
    };
  }>();

  public constructor(initialPreparations: readonly Preparation[] = []) {
    this.preparations = initialPreparations.map((preparation) => ({ ...preparation }));
  }

  public observePreparations(groupId: string, observer: PreparationsObserver): () => void {
    const item = { groupId, observer };
    this.groupObservers.add(item);
    this.notifyGroupObservers(groupId);
    return () => this.groupObservers.delete(item);
  }

  public observePreparation(
    groupId: string,
    preparationId: string,
    observer: {
      next(preparation: Preparation | null): void;
      error(error: PreparationsError): void;
    },
  ): () => void {
    const item = { groupId, preparationId, observer };
    this.docObservers.add(item);
    this.notifyDocObservers(groupId, preparationId);
    return () => this.docObservers.delete(item);
  }

  public async savePreparation(preparation: Preparation): Promise<void> {
    await Promise.resolve();
    const index = this.preparations.findIndex(
      (p) => p.id === preparation.id && p.groupId === preparation.groupId,
    );
    if (index >= 0) {
      this.preparations[index] = preparation;
    } else {
      this.preparations.push(preparation);
    }

    this.notifyGroupObservers(preparation.groupId);
    this.notifyDocObservers(preparation.groupId, preparation.id);
  }

  public async deletePreparation(preparationId: string, groupId: string): Promise<void> {
    await Promise.resolve();
    this.preparations = this.preparations.filter(
      (p) => p.id !== preparationId || p.groupId !== groupId,
    );
    this.notifyGroupObservers(groupId);
    this.notifyDocObservers(groupId, preparationId);
  }

  private notifyGroupObservers(groupId: string) {
    const groupPreps = this.preparations
      .filter((p) => p.groupId === groupId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    for (const { groupId: id, observer } of this.groupObservers) {
      if (id === groupId) observer.next(groupPreps);
    }
  }

  private notifyDocObservers(groupId: string, preparationId: string) {
    const prep =
      this.preparations.find((p) => p.groupId === groupId && p.id === preparationId) || null;
    for (const { groupId: id, preparationId: pId, observer } of this.docObservers) {
      if (id === groupId && pId === preparationId) observer.next(prep);
    }
  }
}
