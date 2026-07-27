import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage';

import {
  RECIPE_DOCUMENT_VERSION,
  hasRecipeErrors,
  parseRecipe,
  validateRecipe,
  validateRecipeImage,
  type Recipe,
  type RecipeImage,
} from '../model';
import {
  RecipesError,
  type RecipeOperationResult,
  type RecipesObserver,
  type RecipesService,
  type SaveRecipeCommand,
} from './RecipesService';

function translatedError(error: unknown) {
  if (error instanceof RecipesError) return error;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : 'recipes/unknown';
  if (code.includes('permission-denied') || code.includes('unauthorized')) {
    return new RecipesError(
      'Você não tem permissão para alterar esta receita.',
      'recipes/permission',
    );
  }
  return new RecipesError('Não foi possível salvar a receita. Tente novamente.', code);
}

function normalizedDraft(command: SaveRecipeCommand) {
  return {
    name: command.draft.name.trim(),
    servings: command.draft.servings,
    ingredients: command.draft.ingredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name.trim(),
      quantity: ingredient.quantity.trim(),
      unit: ingredient.unit.trim(),
    })),
    steps: command.draft.steps.map((step) => ({
      id: step.id,
      instruction: step.instruction.trim(),
      durationMinutes: step.durationMinutes,
    })),
  };
}

function extension(file: File) {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

export class FirebaseRecipesService implements RecipesService {
  private readonly database: Firestore;
  private readonly storage: FirebaseStorage;

  public constructor(database: Firestore, storage: FirebaseStorage) {
    this.database = database;
    this.storage = storage;
  }

  public observeRecipes(groupId: string, observer: RecipesObserver) {
    return onSnapshot(
      query(collection(this.database, 'groups', groupId, 'recipes'), orderBy('updatedAt', 'desc')),
      (snapshot) => {
        observer.next(
          snapshot.docs
            .map((item) => parseRecipe(groupId, item.id, item.data()))
            .filter((item): item is Recipe => item !== null),
        );
      },
      (error) => observer.error(translatedError(error)),
    );
  }

  public async saveRecipe(command: SaveRecipeCommand): Promise<RecipeOperationResult> {
    if (hasRecipeErrors(validateRecipe(command.draft))) {
      throw new RecipesError('Revise os campos obrigatórios.', 'recipes/validation');
    }
    if (command.imageChange.type === 'replace') {
      const imageIssue = validateRecipeImage(command.imageChange.file);
      if (imageIssue) throw new RecipesError(imageIssue, 'recipes/image-invalid');
    }

    const recipeRef = command.recipeId
      ? doc(this.database, 'groups', command.groupId, 'recipes', command.recipeId)
      : doc(collection(this.database, 'groups', command.groupId, 'recipes'));
    let uploadedImage: RecipeImage | null = null;
    let cleanupPath: string | null = null;

    try {
      if (command.imageChange.type === 'replace') {
        uploadedImage = await this.uploadImage(
          command.groupId,
          recipeRef.id,
          command.imageChange.file,
        );
      }

      await runTransaction(this.database, async (transaction) => {
        const snapshot = await transaction.get(recipeRef);
        const draft = normalizedDraft(command);
        if (!command.recipeId) {
          if (snapshot.exists()) {
            throw new RecipesError('A receita já existe.', 'recipes/conflict');
          }
          transaction.set(recipeRef, {
            version: RECIPE_DOCUMENT_VERSION,
            ...draft,
            authorId: command.authorId,
            authorName: command.authorName,
            revision: 1,
            image: uploadedImage,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }

        const latest = snapshot.exists()
          ? parseRecipe(command.groupId, recipeRef.id, snapshot.data())
          : null;
        if (!latest) throw new RecipesError('Receita não encontrada.', 'recipes/not-found');
        if (latest.revision !== command.expectedRevision) {
          throw new RecipesError(
            'Esta receita mudou em outro dispositivo. Revise a versão atual antes de salvar.',
            'recipes/conflict',
            latest,
          );
        }
        const nextImage =
          command.imageChange.type === 'keep'
            ? latest.image
            : command.imageChange.type === 'remove'
              ? null
              : uploadedImage;
        if (command.imageChange.type !== 'keep') cleanupPath = latest.image?.path ?? null;
        transaction.update(recipeRef, {
          ...draft,
          revision: latest.revision + 1,
          image: nextImage,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (error) {
      if (uploadedImage) await this.ignoreMissingDelete(uploadedImage.path);
      throw translatedError(error);
    }

    const warning = cleanupPath
      ? await this.cleanupWarning(
          cleanupPath,
          'A receita foi salva, mas a imagem anterior não pôde ser removida.',
        )
      : undefined;
    return { recipeId: recipeRef.id, warning };
  }

  public async deleteRecipe(recipe: Recipe, userId: string): Promise<RecipeOperationResult> {
    const recipeRef = doc(this.database, 'groups', recipe.groupId, 'recipes', recipe.id);
    try {
      await runTransaction(this.database, async (transaction) => {
        const snapshot = await transaction.get(recipeRef);
        const latest = snapshot.exists()
          ? parseRecipe(recipe.groupId, recipe.id, snapshot.data())
          : null;
        if (!latest) throw new RecipesError('Receita não encontrada.', 'recipes/not-found');
        if (latest.authorId !== userId) {
          throw new RecipesError(
            'Somente quem criou pode excluir esta receita.',
            'recipes/permission',
          );
        }
        if (latest.revision !== recipe.revision) {
          throw new RecipesError('A receita mudou antes da exclusão.', 'recipes/conflict', latest);
        }
        transaction.delete(recipeRef);
      });
    } catch (error) {
      throw translatedError(error);
    }

    const warning = recipe.image
      ? await this.cleanupWarning(
          recipe.image.path,
          'A receita foi excluída, mas a imagem ainda aguarda limpeza.',
        )
      : undefined;
    return { recipeId: recipe.id, warning };
  }

  private async uploadImage(groupId: string, recipeId: string, file: File) {
    const path = `groups/${groupId}/recipes/${recipeId}/${crypto.randomUUID()}.${extension(file)}`;
    const imageRef = ref(this.storage, path);
    const snapshot = await uploadBytes(imageRef, file, { contentType: file.type });
    return {
      path,
      url: await getDownloadURL(snapshot.ref),
      contentType: file.type,
      size: file.size,
    };
  }

  private async cleanupWarning(path: string, message: string) {
    try {
      await deleteObject(ref(this.storage, path));
      return undefined;
    } catch {
      return message;
    }
  }

  private async ignoreMissingDelete(path: string) {
    try {
      await deleteObject(ref(this.storage, path));
    } catch {
      // A gravação principal falhou; uma rotina operacional pode remover eventual órfão.
    }
  }
}
