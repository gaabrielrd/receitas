export const RECIPE_DOCUMENT_VERSION = 1;
export const MAX_RECIPE_IMAGE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_RECIPE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}

export interface RecipeStep {
  id: string;
  instruction: string;
  durationMinutes: number | null;
}

export interface RecipeImage {
  path: string;
  url: string;
  contentType: string;
  size: number;
}

export interface RecipeDraft {
  name: string;
  servings: number | null;
  ingredients: readonly RecipeIngredient[];
  steps: readonly RecipeStep[];
}

export interface Recipe extends RecipeDraft {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  revision: number;
  image: RecipeImage | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RecipeValidationErrors {
  name?: string;
  servings?: string;
  ingredients?: Record<string, string>;
  steps?: Record<string, string>;
}

interface TimestampLike {
  toDate: () => Date;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (isRecord(value) && typeof value.toDate === 'function') {
    return (value as unknown as TimestampLike).toDate();
  }
  return null;
}

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function parseIngredient(value: unknown): RecipeIngredient | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null;
  return {
    id: value.id,
    name: text(value.name),
    quantity: text(value.quantity),
    unit: text(value.unit),
  };
}

function parseStep(value: unknown): RecipeStep | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null;
  const durationMinutes =
    typeof value.durationMinutes === 'number' && value.durationMinutes > 0
      ? value.durationMinutes
      : null;
  return { id: value.id, instruction: text(value.instruction), durationMinutes };
}

function parseImage(value: unknown): RecipeImage | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.path !== 'string' ||
    typeof value.url !== 'string' ||
    typeof value.contentType !== 'string' ||
    typeof value.size !== 'number'
  ) {
    return null;
  }
  return {
    path: value.path,
    url: value.url,
    contentType: value.contentType,
    size: value.size,
  };
}

export function createRecipeDraft(): RecipeDraft {
  return {
    name: '',
    servings: null,
    ingredients: [{ id: crypto.randomUUID(), name: '', quantity: '', unit: '' }],
    steps: [{ id: crypto.randomUUID(), instruction: '', durationMinutes: null }],
  };
}

export function validateRecipe(draft: RecipeDraft): RecipeValidationErrors {
  const errors: RecipeValidationErrors = {};
  if (!draft.name.trim()) errors.name = 'Informe o nome da receita.';
  if (draft.name.trim().length > 120) errors.name = 'Use no máximo 120 caracteres.';
  if (draft.servings !== null && (!Number.isInteger(draft.servings) || draft.servings <= 0)) {
    errors.servings = 'Informe um número inteiro maior que zero.';
  }

  const ingredientErrors = Object.fromEntries(
    draft.ingredients
      .filter((ingredient) => !ingredient.name.trim())
      .map((ingredient) => [ingredient.id, 'Informe o nome do ingrediente.']),
  );
  if (draft.ingredients.length === 0) ingredientErrors._list = 'Adicione ao menos um ingrediente.';
  if (Object.keys(ingredientErrors).length > 0) errors.ingredients = ingredientErrors;

  const stepErrors = Object.fromEntries(
    draft.steps.flatMap((step) => {
      if (!step.instruction.trim()) return [[step.id, 'Descreva esta etapa.']];
      if (
        step.durationMinutes !== null &&
        (!Number.isInteger(step.durationMinutes) || step.durationMinutes <= 0)
      ) {
        return [[step.id, 'A duração deve ser um número inteiro maior que zero.']];
      }
      return [];
    }),
  );
  if (draft.steps.length === 0) stepErrors._list = 'Adicione ao menos uma etapa.';
  if (Object.keys(stepErrors).length > 0) errors.steps = stepErrors;
  return errors;
}

export function hasRecipeErrors(errors: RecipeValidationErrors) {
  return Object.keys(errors).length > 0;
}

export function validateRecipeImage(file: File) {
  if (
    !ACCEPTED_RECIPE_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_RECIPE_IMAGE_TYPES)[number])
  ) {
    return 'Escolha uma imagem JPEG, PNG ou WebP.';
  }
  if (file.size > MAX_RECIPE_IMAGE_BYTES) return 'A imagem deve ter no máximo 5 MiB.';
  return null;
}

export function parseRecipe(groupId: string, id: string, value: unknown): Recipe | null {
  if (!isRecord(value)) return null;
  const createdAt = parseDate(value.createdAt);
  const updatedAt = parseDate(value.updatedAt);
  const ingredients = Array.isArray(value.ingredients)
    ? value.ingredients
        .map(parseIngredient)
        .filter((item): item is RecipeIngredient => item !== null)
    : [];
  const steps = Array.isArray(value.steps)
    ? value.steps.map(parseStep).filter((item): item is RecipeStep => item !== null)
    : [];
  if (
    value.version !== RECIPE_DOCUMENT_VERSION ||
    typeof value.name !== 'string' ||
    typeof value.authorId !== 'string' ||
    typeof value.authorName !== 'string' ||
    typeof value.revision !== 'number' ||
    !createdAt ||
    !updatedAt
  ) {
    return null;
  }
  return {
    id,
    groupId,
    name: value.name,
    servings: typeof value.servings === 'number' ? value.servings : null,
    ingredients,
    steps,
    authorId: value.authorId,
    authorName: value.authorName,
    revision: value.revision,
    image: value.image === null ? null : parseImage(value.image),
    createdAt,
    updatedAt,
  };
}
