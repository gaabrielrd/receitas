import type { Recipe, RecipeDraft } from '../model';

export interface RecipesObserver {
  next: (recipes: readonly Recipe[]) => void;
  error: (error: unknown) => void;
}

export type RecipeImageChange =
  { type: 'keep' } | { type: 'remove' } | { type: 'replace'; file: File };

export interface SaveRecipeCommand {
  groupId: string;
  recipeId?: string;
  expectedRevision?: number;
  authorId: string;
  authorName: string;
  draft: RecipeDraft;
  previousImagePath?: string | null;
  imageChange: RecipeImageChange;
}

export interface RecipeOperationResult {
  recipeId: string;
  warning?: string;
}

export interface RecipesService {
  observeRecipes: (groupId: string, observer: RecipesObserver) => () => void;
  saveRecipe: (command: SaveRecipeCommand) => Promise<RecipeOperationResult>;
  deleteRecipe: (recipe: Recipe, userId: string) => Promise<RecipeOperationResult>;
}

export class RecipesError extends Error {
  public readonly code: string;
  public readonly latest: Recipe | null;

  public constructor(message: string, code = 'recipes/unknown', latest: Recipe | null = null) {
    super(message);
    this.name = 'RecipesError';
    this.code = code;
    this.latest = latest;
  }
}
