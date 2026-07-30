import type { Preparation } from '../model';

export class PreparationsError extends Error {
  public readonly code: string;

  public constructor(message: string, code: string) {
    super(message);
    this.name = 'PreparationsError';
    this.code = code;
  }
}

export interface PreparationsObserver {
  next(preparations: readonly Preparation[]): void;
  error(error: PreparationsError): void;
}

export interface PreparationsService {
  observePreparations(groupId: string, observer: PreparationsObserver): () => void;
  observePreparation(
    groupId: string,
    preparationId: string,
    observer: {
      next(preparation: Preparation | null): void;
      error(error: PreparationsError): void;
    },
  ): () => void;
  savePreparation(preparation: Preparation, basePreparation?: Preparation): Promise<void>;
  deletePreparation(preparationId: string, groupId: string): Promise<void>;
}
