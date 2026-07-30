export const PREPARATION_DOCUMENT_VERSION = 1;

export interface PreparationSnapshotIngredient {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}

export interface PreparationSnapshotStep {
  id: string;
  instruction: string;
  durationMinutes: number | null;
}

export interface PreparationSnapshot {
  recipeId: string;
  name: string;
  servings: number | null;
  ingredients: readonly PreparationSnapshotIngredient[];
  steps: readonly PreparationSnapshotStep[];
}

export interface PreparationEvent {
  authorId: string;
  authorName: string;
  at: Date;
}

export type PreparationStatus = 'active' | 'completed';

export interface Preparation {
  id: string;
  groupId: string;
  snapshot: PreparationSnapshot;
  status: PreparationStatus;

  checkedIngredients: readonly string[];
  checkedSteps: readonly string[];

  startedBy: PreparationEvent;
  completedBy: PreparationEvent | null;
  lastUpdatedBy?: PreparationEvent | null;

  hasPendingWrites?: boolean;
  isFromCache?: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export type PreparationChange =
  | { type: 'ingredient'; itemId: string; checked: boolean }
  | { type: 'step'; itemId: string; checked: boolean }
  | { type: 'complete' }
  | { type: 'reopen' };

function changedItem(
  previous: readonly string[],
  next: readonly string[],
): { itemId: string; checked: boolean } | null {
  const candidates = new Set([...previous, ...next]);
  const changed = [...candidates].filter(
    (itemId) => previous.includes(itemId) !== next.includes(itemId),
  );
  if (changed.length !== 1) return null;
  const itemId = changed[0]!;
  return { itemId, checked: next.includes(itemId) };
}

export function describePreparationChange(
  previous: Preparation,
  next: Preparation,
): PreparationChange {
  if (previous.id !== next.id || previous.groupId !== next.groupId) {
    throw new Error('A alteração pertence a outra sessão de preparo.');
  }

  if (previous.status !== next.status) {
    if (previous.status === 'active' && next.status === 'completed') return { type: 'complete' };
    if (previous.status === 'completed' && next.status === 'active') return { type: 'reopen' };
  }

  const ingredient = changedItem(previous.checkedIngredients, next.checkedIngredients);
  const step = changedItem(previous.checkedSteps, next.checkedSteps);
  if (ingredient && !step) return { type: 'ingredient', ...ingredient };
  if (step && !ingredient) return { type: 'step', ...step };

  throw new Error('A sessão contém uma alteração não suportada ou ambígua.');
}

export function startPreparation(
  id: string,
  groupId: string,
  recipe: {
    id: string;
    name: string;
    servings: number | null;
    ingredients: readonly PreparationSnapshotIngredient[];
    steps: readonly PreparationSnapshotStep[];
  },
  authorId: string,
  authorName: string,
  now = new Date(),
): Preparation {
  const snapshot: PreparationSnapshot = {
    recipeId: recipe.id,
    name: recipe.name,
    servings: recipe.servings,
    ingredients: recipe.ingredients.map((i) => ({ ...i })),
    steps: recipe.steps.map((s) => ({ ...s })),
  };

  return {
    id,
    groupId,
    snapshot,
    status: 'active',
    checkedIngredients: [],
    checkedSteps: [],
    startedBy: { authorId, authorName, at: now },
    completedBy: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function toggleIngredient(
  preparation: Preparation,
  ingredientId: string,
  authorId?: string,
  authorName?: string,
  now = new Date(),
): Preparation {
  if (preparation.status === 'completed') return preparation;

  const checked = preparation.checkedIngredients.includes(ingredientId);
  const newChecked = checked
    ? preparation.checkedIngredients.filter((id) => id !== ingredientId)
    : [...preparation.checkedIngredients, ingredientId];

  return {
    ...preparation,
    checkedIngredients: newChecked,
    lastUpdatedBy:
      authorId && authorName ? { authorId, authorName, at: now } : preparation.lastUpdatedBy,
    updatedAt: now,
  };
}

export function toggleStep(
  preparation: Preparation,
  stepId: string,
  authorId?: string,
  authorName?: string,
  now = new Date(),
): Preparation {
  if (preparation.status === 'completed') return preparation;

  const checked = preparation.checkedSteps.includes(stepId);
  const newChecked = checked
    ? preparation.checkedSteps.filter((id) => id !== stepId)
    : [...preparation.checkedSteps, stepId];

  return {
    ...preparation,
    checkedSteps: newChecked,
    lastUpdatedBy:
      authorId && authorName ? { authorId, authorName, at: now } : preparation.lastUpdatedBy,
    updatedAt: now,
  };
}

export function canCompletePreparation(preparation: Preparation): boolean {
  if (preparation.status === 'completed') return false;

  const allIngredientsChecked = preparation.snapshot.ingredients.every((i) =>
    preparation.checkedIngredients.includes(i.id),
  );

  const allStepsChecked = preparation.snapshot.steps.every((s) =>
    preparation.checkedSteps.includes(s.id),
  );

  return allIngredientsChecked && allStepsChecked;
}

export function completePreparation(
  preparation: Preparation,
  authorId: string,
  authorName: string,
  now = new Date(),
): Preparation {
  if (!canCompletePreparation(preparation)) {
    throw new Error('Não é possível concluir a sessão: itens pendentes.');
  }

  const event = { authorId, authorName, at: now };
  return {
    ...preparation,
    status: 'completed',
    completedBy: event,
    lastUpdatedBy: event,
    updatedAt: now,
  };
}

export function reopenPreparation(
  preparation: Preparation,
  authorId?: string,
  authorName?: string,
  now = new Date(),
): Preparation {
  if (preparation.status === 'active') return preparation;

  return {
    ...preparation,
    status: 'active',
    completedBy: null,
    lastUpdatedBy:
      authorId && authorName ? { authorId, authorName, at: now } : preparation.lastUpdatedBy,
    updatedAt: now,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (isRecord(value) && typeof value.toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

function parseEvent(value: unknown): PreparationEvent | null {
  if (!isRecord(value)) return null;
  const at = parseDate(value.at);
  if (typeof value.authorId !== 'string' || typeof value.authorName !== 'string' || !at)
    return null;
  return { authorId: value.authorId, authorName: value.authorName, at };
}

export function parsePreparation(groupId: string, id: string, value: unknown): Preparation | null {
  if (!isRecord(value) || value.version !== PREPARATION_DOCUMENT_VERSION) return null;

  const createdAt = parseDate(value.createdAt);
  const updatedAt = parseDate(value.updatedAt);
  const startedBy = parseEvent(value.startedBy);
  const completedBy = value.completedBy ? parseEvent(value.completedBy) : null;
  const lastUpdatedBy = value.lastUpdatedBy ? parseEvent(value.lastUpdatedBy) : null;

  if (!createdAt || !updatedAt || !startedBy) return null;
  if (value.status !== 'active' && value.status !== 'completed') return null;

  const snapshot = value.snapshot;
  if (!isRecord(snapshot)) return null;

  return {
    id,
    groupId,
    snapshot: snapshot as unknown as PreparationSnapshot,
    status: value.status,
    checkedIngredients: Array.isArray(value.checkedIngredients) ? value.checkedIngredients : [],
    checkedSteps: Array.isArray(value.checkedSteps) ? value.checkedSteps : [],
    startedBy,
    completedBy,
    lastUpdatedBy,
    createdAt,
    updatedAt,
  };
}

export function detectRemoteAction(
  prev: Preparation | undefined,
  next: Preparation,
  currentUserId: string,
): { authorName: string; action: string; at: Date } | null {
  if (!prev) return null;

  const author = next.lastUpdatedBy ?? next.completedBy ?? next.startedBy;
  if (!author || author.authorId === currentUserId) return null;

  if (prev.status !== 'completed' && next.status === 'completed') {
    return { authorName: author.authorName, action: 'concluiu a sessão de preparo', at: author.at };
  }

  if (prev.status === 'completed' && next.status === 'active') {
    return { authorName: author.authorName, action: 'reabriu a sessão de preparo', at: author.at };
  }

  // Check ingredient changes
  for (const ing of next.snapshot.ingredients) {
    const wasChecked = prev.checkedIngredients.includes(ing.id);
    const isChecked = next.checkedIngredients.includes(ing.id);
    if (!wasChecked && isChecked) {
      return { authorName: author.authorName, action: `marcou "${ing.name}"`, at: author.at };
    }
    if (wasChecked && !isChecked) {
      return { authorName: author.authorName, action: `desmarcou "${ing.name}"`, at: author.at };
    }
  }

  // Check step changes
  for (let i = 0; i < next.snapshot.steps.length; i++) {
    const step = next.snapshot.steps[i]!;
    const wasChecked = prev.checkedSteps.includes(step.id);
    const isChecked = next.checkedSteps.includes(step.id);
    if (!wasChecked && isChecked) {
      return {
        authorName: author.authorName,
        action: `marcou a etapa ${i + 1}`,
        at: author.at,
      };
    }
    if (wasChecked && !isChecked) {
      return {
        authorName: author.authorName,
        action: `desmarcou a etapa ${i + 1}`,
        at: author.at,
      };
    }
  }

  return null;
}
