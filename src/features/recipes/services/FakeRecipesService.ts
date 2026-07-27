import type { Recipe } from '../model';
import {
  RecipesError,
  type RecipeOperationResult,
  type RecipesObserver,
  type RecipesService,
  type SaveRecipeCommand,
} from './RecipesService';

const NOW = new Date('2026-07-27T12:00:00.000Z');

export class FakeRecipesService implements RecipesService {
  private readonly recipes = new Map<string, Recipe[]>();
  private readonly observers = new Map<string, RecipesObserver>();
  private operationError: RecipesError | null = null;
  private sequence = 0;

  public constructor(seed: readonly Recipe[] = []) {
    for (const recipe of seed) {
      this.recipes.set(recipe.groupId, [...(this.recipes.get(recipe.groupId) ?? []), recipe]);
    }
  }

  public observeRecipes(groupId: string, observer: RecipesObserver) {
    this.observers.set(groupId, observer);
    observer.next(this.recipes.get(groupId) ?? []);
    return () => this.observers.delete(groupId);
  }

  public saveRecipe(command: SaveRecipeCommand) {
    if (this.operationError) return Promise.reject(this.operationError);
    const groupRecipes = [...(this.recipes.get(command.groupId) ?? [])];
    const current = command.recipeId
      ? groupRecipes.find((recipe) => recipe.id === command.recipeId)
      : undefined;
    if (current && current.revision !== command.expectedRevision) {
      return Promise.reject(
        new RecipesError('Esta receita mudou em outro dispositivo.', 'recipes/conflict', current),
      );
    }
    const recipeId = current?.id ?? `receita-${++this.sequence}`;
    const image =
      command.imageChange.type === 'keep'
        ? (current?.image ?? null)
        : command.imageChange.type === 'remove'
          ? null
          : {
              path: `groups/${command.groupId}/recipes/${recipeId}/imagem.jpg`,
              url: 'https://example.com/imagem.jpg',
              contentType: command.imageChange.file.type,
              size: command.imageChange.file.size,
            };
    const saved: Recipe = {
      id: recipeId,
      groupId: command.groupId,
      ...command.draft,
      authorId: current?.authorId ?? command.authorId,
      authorName: current?.authorName ?? command.authorName,
      revision: (current?.revision ?? 0) + 1,
      image,
      createdAt: current?.createdAt ?? NOW,
      updatedAt: NOW,
    };
    this.recipes.set(command.groupId, [
      saved,
      ...groupRecipes.filter((item) => item.id !== recipeId),
    ]);
    this.emit(command.groupId);
    return Promise.resolve({ recipeId } satisfies RecipeOperationResult);
  }

  public deleteRecipe(recipe: Recipe, userId: string) {
    if (this.operationError) return Promise.reject(this.operationError);
    if (recipe.authorId !== userId) {
      return Promise.reject(
        new RecipesError('Somente quem criou pode excluir esta receita.', 'recipes/permission'),
      );
    }
    this.recipes.set(
      recipe.groupId,
      (this.recipes.get(recipe.groupId) ?? []).filter((item) => item.id !== recipe.id),
    );
    this.emit(recipe.groupId);
    return Promise.resolve({ recipeId: recipe.id } satisfies RecipeOperationResult);
  }

  public setOperationError(error: RecipesError | null) {
    this.operationError = error;
  }

  public emitRemote(recipe: Recipe) {
    this.recipes.set(recipe.groupId, [
      recipe,
      ...(this.recipes.get(recipe.groupId) ?? []).filter((item) => item.id !== recipe.id),
    ]);
    this.emit(recipe.groupId);
  }

  private emit(groupId: string) {
    this.observers.get(groupId)?.next(this.recipes.get(groupId) ?? []);
  }
}
