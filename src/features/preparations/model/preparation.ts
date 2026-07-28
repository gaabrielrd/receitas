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

  createdAt: Date;
  updatedAt: Date;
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
    updatedAt: now,
  };
}

export function toggleStep(
  preparation: Preparation,
  stepId: string,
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

  return {
    ...preparation,
    status: 'completed',
    completedBy: { authorId, authorName, at: now },
    updatedAt: now,
  };
}

export function reopenPreparation(preparation: Preparation, now = new Date()): Preparation {
  if (preparation.status === 'active') return preparation;

  return {
    ...preparation,
    status: 'active',
    completedBy: null,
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
    createdAt,
    updatedAt,
  };
}
