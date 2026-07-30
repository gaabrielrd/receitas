import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { usePreparations } from '@/features/preparations';

import { useAuth } from '@/features/auth';
import { useGroups } from '@/features/groups';
import { Button, Dropdown, DropdownItem, Icon, StatusView } from '@/shared/components';
import {
  AIGeneratorDialog,
  AIGalleryDialog,
  AIImageGeneratorDialog,
  type GeneratedRecipePreview,
} from '../../ai-generation';

import {
  createRecipeDraft,
  hasRecipeErrors,
  validateRecipe,
  validateRecipeImage,
  type Recipe,
  type RecipeDraft,
  type RecipeIngredient,
  type RecipeStep,
  type RecipeValidationErrors,
} from '../model';
import { useRecipes } from '../recipesContext';
import type { RecipeImageChange } from '../services';
import styles from './RecipesPage.module.css';

function draftFrom(recipe: Recipe): RecipeDraft {
  return {
    name: recipe.name,
    servings: recipe.servings,
    ingredients: recipe.ingredients.map((ingredient) => ({ ...ingredient })),
    steps: recipe.steps.map((step) => ({ ...step })),
  };
}

function move<T>(items: readonly T[], index: number, direction: -1 | 1) {
  const destination = index + direction;
  if (destination < 0 || destination >= items.length) return [...items];
  const next = [...items];
  [next[index], next[destination]] = [next[destination]!, next[index]!];
  return next;
}

function RecipeEditor({
  recipe,
  initialAiData,
  onClose,
  onOpenAiDialog,
}: {
  recipe: Recipe | null;
  initialAiData?: { draft: RecipeDraft; file?: File };
  onClose: () => void;
  onOpenAiDialog: () => void;
}) {
  const { conflict, error, save, status } = useRecipes();
  const [baseRecipe, setBaseRecipe] = useState(recipe);
  const [draft, setDraft] = useState<RecipeDraft>(() =>
    initialAiData ? initialAiData.draft : recipe ? draftFrom(recipe) : createRecipeDraft(),
  );
  const [errors, setErrors] = useState<RecipeValidationErrors>({});
  const [imageChange, setImageChange] = useState<RecipeImageChange>(() =>
    initialAiData?.file ? { type: 'replace', file: initialAiData.file } : { type: 'keep' },
  );
  const [imageIssue, setImageIssue] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [imageGeneratorOpen, setImageGeneratorOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [prevAiData, setPrevAiData] = useState(initialAiData);
  if (initialAiData !== prevAiData) {
    setPrevAiData(initialAiData);
    if (initialAiData) {
      setDraft(initialAiData.draft);
      if (initialAiData.file) {
        setImageChange({ type: 'replace', file: initialAiData.file });
      }
      setErrors({});
      setImageIssue(null);
    }
  }

  function updateIngredient(id: string, patch: Partial<RecipeIngredient>) {
    setDraft((current) => ({
      ...current,
      ingredients: current.ingredients.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function updateStep(id: string, patch: Partial<RecipeStep>) {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function selectImage(file: File | undefined) {
    if (!file) return;
    const issue = validateRecipeImage(file);
    setImageIssue(issue);
    if (!issue) setImageChange({ type: 'replace', file });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateRecipe(draft);
    setErrors(nextErrors);
    if (hasRecipeErrors(nextErrors) || imageIssue) {
      queueMicrotask(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    try {
      await save(draft, baseRecipe, imageChange);
      onClose();
    } catch {
      // Mantém formulário e arquivo escolhidos para recuperação ou revisão do conflito.
    }
  }

  function loadConflict() {
    if (!conflict) return;
    setBaseRecipe(conflict);
    setDraft(draftFrom(conflict));
    setImageChange({ type: 'keep' });
    setErrors({});
  }

  return (
    <form
      ref={formRef}
      className={styles.editor}
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <header className={styles.editorHeader}>
        <div>
          <p className={styles.eyebrow}>{baseRecipe ? 'Editar receita' : 'Nova receita'}</p>
          <h1>{baseRecipe ? baseRecipe.name : 'Anote o que vamos cozinhar'}</h1>
        </div>
        <Button variant="secondary" icon="arrow_back" onClick={onClose}>
          Fechar
        </Button>
      </header>

      {error ? (
        <div className={styles.feedback} role="alert">
          <span>{error}</span>
          {conflict ? (
            <Button variant="secondary" icon="refresh" onClick={loadConflict}>
              Carregar versão atual
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.primaryFields}>
        <label>
          <span>Nome da receita</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              name="recipe-name"
              aria-label="Nome da receita"
              value={draft.name}
              maxLength={120}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'recipe-name-error' : undefined}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              style={{ flex: 1 }}
            />
            <Button type="button" variant="secondary" icon="auto_awesome" onClick={onOpenAiDialog}>
              Gerar com IA
            </Button>
          </div>
          {errors.name ? <small id="recipe-name-error">{errors.name}</small> : null}
        </label>
        <label>
          <span>Porções (opcional)</span>
          <input
            name="recipe-servings"
            type="number"
            min="1"
            step="1"
            value={draft.servings ?? ''}
            aria-invalid={Boolean(errors.servings)}
            onChange={(event) =>
              setDraft({
                ...draft,
                servings: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
          {errors.servings ? <small>{errors.servings}</small> : null}
        </label>
      </div>

      <fieldset className={styles.dynamicSection}>
        <legend>Ingredientes</legend>
        <p>Quantidade e unidade são opcionais; a ordem será preservada.</p>
        {errors.ingredients?._list ? <small>{errors.ingredients._list}</small> : null}
        <ol>
          {draft.ingredients.map((ingredient, index) => (
            <li key={ingredient.id}>
              <span className={styles.order}>{String(index + 1).padStart(2, '0')}</span>
              <label className={styles.ingredientName}>
                <span>Ingrediente {index + 1}</span>
                <input
                  value={ingredient.name}
                  aria-label={`Ingrediente ${index + 1}`}
                  aria-invalid={Boolean(errors.ingredients?.[ingredient.id])}
                  onChange={(event) =>
                    updateIngredient(ingredient.id, { name: event.target.value })
                  }
                />
                {errors.ingredients?.[ingredient.id] ? (
                  <small>{errors.ingredients[ingredient.id]}</small>
                ) : null}
              </label>
              <label>
                <span>Quantidade</span>
                <input
                  value={ingredient.quantity}
                  onChange={(event) =>
                    updateIngredient(ingredient.id, { quantity: event.target.value })
                  }
                />
              </label>
              <label>
                <span>Unidade</span>
                <input
                  value={ingredient.unit}
                  onChange={(event) =>
                    updateIngredient(ingredient.id, { unit: event.target.value })
                  }
                />
              </label>
              <div className={styles.rowActions} aria-label={`Ordenar ingrediente ${index + 1}`}>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={index === 0}
                  onClick={() =>
                    setDraft({ ...draft, ingredients: move(draft.ingredients, index, -1) })
                  }
                  aria-label="Mover ingrediente para cima"
                >
                  <Icon name="arrow_upward" size="small" />
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={index === draft.ingredients.length - 1}
                  onClick={() =>
                    setDraft({ ...draft, ingredients: move(draft.ingredients, index, 1) })
                  }
                  aria-label="Mover ingrediente para baixo"
                >
                  <Icon name="arrow_downward" size="small" />
                </button>
                <button
                  type="button"
                  className={styles.dangerIconButton}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      ingredients: draft.ingredients.filter((item) => item.id !== ingredient.id),
                    })
                  }
                  aria-label="Remover ingrediente"
                >
                  <Icon name="delete" size="small" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          variant="secondary"
          icon="add"
          onClick={() =>
            setDraft({
              ...draft,
              ingredients: [
                ...draft.ingredients,
                { id: crypto.randomUUID(), name: '', quantity: '', unit: '' },
              ],
            })
          }
        >
          Adicionar ingrediente
        </Button>
      </fieldset>

      <fieldset className={styles.dynamicSection}>
        <legend>Etapas</legend>
        <p>A duração é opcional e serve como referência para o preparo.</p>
        {errors.steps?._list ? <small>{errors.steps._list}</small> : null}
        <ol>
          {draft.steps.map((step, index) => (
            <li key={step.id} className={styles.stepRow}>
              <span className={styles.order}>{String(index + 1).padStart(2, '0')}</span>
              <label className={styles.stepInstruction}>
                <span>Etapa {index + 1}</span>
                <textarea
                  rows={2}
                  value={step.instruction}
                  aria-label={`Etapa ${index + 1}`}
                  aria-invalid={Boolean(errors.steps?.[step.id])}
                  onChange={(event) => updateStep(step.id, { instruction: event.target.value })}
                />
                {errors.steps?.[step.id] ? <small>{errors.steps[step.id]}</small> : null}
              </label>
              <label>
                <span>Minutos</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={step.durationMinutes ?? ''}
                  onChange={(event) =>
                    updateStep(step.id, {
                      durationMinutes: event.target.value ? Number(event.target.value) : null,
                    })
                  }
                />
              </label>
              <div className={styles.rowActions} aria-label={`Ordenar etapa ${index + 1}`}>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={index === 0}
                  onClick={() => setDraft({ ...draft, steps: move(draft.steps, index, -1) })}
                  aria-label="Mover etapa para cima"
                >
                  <Icon name="arrow_upward" size="small" />
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={index === draft.steps.length - 1}
                  onClick={() => setDraft({ ...draft, steps: move(draft.steps, index, 1) })}
                  aria-label="Mover etapa para baixo"
                >
                  <Icon name="arrow_downward" size="small" />
                </button>
                <button
                  type="button"
                  className={styles.dangerIconButton}
                  onClick={() =>
                    setDraft({ ...draft, steps: draft.steps.filter((item) => item.id !== step.id) })
                  }
                  aria-label="Remover etapa"
                >
                  <Icon name="delete" size="small" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          variant="secondary"
          icon="add"
          onClick={() =>
            setDraft({
              ...draft,
              steps: [
                ...draft.steps,
                { id: crypto.randomUUID(), instruction: '', durationMinutes: null },
              ],
            })
          }
        >
          Adicionar etapa
        </Button>
      </fieldset>

      <fieldset className={styles.imageSection}>
        <legend>Imagem (opcional)</legend>
        {baseRecipe?.image && imageChange.type === 'keep' ? (
          <img src={baseRecipe.image.url} alt={`Imagem atual de ${baseRecipe.name}`} />
        ) : null}
        <div className={styles.imagePicker}>
          <span>JPEG, PNG ou WebP de até 5 MiB</span>
          <div className={styles.imageActions} role="group" aria-label="Ações da imagem">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="JPEG, PNG ou WebP de até 5 MiB"
              aria-invalid={Boolean(imageIssue)}
              onChange={(event) => selectImage(event.target.files?.[0])}
            />
            <Button
              type="button"
              variant="secondary"
              icon="photo_library"
              onClick={() => setGalleryOpen(true)}
            >
              Galeria IA
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon="palette"
              onClick={() => setImageGeneratorOpen(true)}
            >
              Gerar Imagem
            </Button>
            {baseRecipe?.image && imageChange.type !== 'remove' ? (
              <Button
                variant="secondary"
                icon="delete"
                onClick={() => setImageChange({ type: 'remove' })}
              >
                Remover imagem
              </Button>
            ) : null}
          </div>
        </div>
        {imageChange.type === 'replace' ? (
          <p role="status">Nova imagem: {imageChange.file.name}</p>
        ) : null}
        {imageIssue ? <small role="alert">{imageIssue}</small> : null}
      </fieldset>

      {galleryOpen && (
        <AIGalleryDialog
          onClose={() => setGalleryOpen(false)}
          onSelect={(file) => {
            selectImage(file);
            setGalleryOpen(false);
          }}
        />
      )}

      {imageGeneratorOpen && (
        <AIImageGeneratorDialog
          initialPrompt={draft.name || ''}
          onClose={() => setImageGeneratorOpen(false)}
          onConfirm={(file) => {
            selectImage(file);
            setImageGeneratorOpen(false);
          }}
        />
      )}

      <footer className={styles.editorFooter}>
        <span>
          {status === 'saving' ? 'Salvando com segurança…' : 'A ordem atual será mantida.'}
        </span>
        <Button type="submit" disabled={status === 'saving'}>
          {baseRecipe ? 'Salvar alterações' : 'Criar receita'}
        </Button>
      </footer>
    </form>
  );
}

function RecipeDetail({
  recipe,
  onEdit,
  onClose,
}: {
  recipe: Recipe;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { session } = useAuth();
  const { remove, status } = useRecipes();
  const { preparations, start } = usePreparations();
  const navigate = useNavigate();
  const canDelete = session.status === 'authenticated' && recipe.authorId === session.profile.uid;

  const activePrep = preparations.find(
    (p) => p.snapshot.recipeId === recipe.id && p.status === 'active',
  );
  const preparationHistory = preparations
    .filter(
      (preparation) =>
        preparation.snapshot.recipeId === recipe.id && preparation.status === 'completed',
    )
    .sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime());

  async function confirmDelete() {
    if (!window.confirm(`Excluir a receita “${recipe.name}”?`)) return;
    try {
      await remove(recipe);
      onClose();
    } catch {
      // A tela global mantém o erro observável.
    }
  }

  return (
    <article className={styles.detail}>
      {recipe.image ? (
        <img className={styles.detailImage} src={recipe.image.url} alt={`Foto de ${recipe.name}`} />
      ) : null}
      <header>
        <div>
          <p className={styles.eyebrow}>Receita do grupo</p>
          <h1>{recipe.name}</h1>
          <p>
            {recipe.servings ? `${recipe.servings} porções · ` : ''}Criada por {recipe.authorName}
          </p>
        </div>
        <div className={styles.detailActions}>
          <Button variant="secondary" icon="arrow_back" onClick={onClose}>
            Voltar
          </Button>
          <Button
            icon="play_arrow"
            onClick={() =>
              void (async () => {
                try {
                  const prepId = await start(recipe);
                  void navigate(`/app/preparo/${prepId}`);
                } catch (error) {
                  console.error(error);
                }
              })()
            }
          >
            {activePrep ? 'Continuar preparo' : 'Iniciar preparo'}
          </Button>
          <Dropdown
            align="right"
            trigger={<Icon name="more_horiz" />}
            triggerClassName={styles.recipeActionsTrigger}
            triggerLabel="Mais ações da receita"
          >
            <DropdownItem onClick={onEdit}>
              <Icon name="edit" size="small" />
              Editar
            </DropdownItem>
            {canDelete ? (
              <DropdownItem
                className={styles.dangerMenuItem}
                disabled={status === 'saving'}
                onClick={() => void confirmDelete()}
              >
                <Icon name="delete" size="small" />
                Excluir
              </DropdownItem>
            ) : null}
          </Dropdown>
        </div>
      </header>
      <div className={styles.recipeColumns}>
        <section>
          <h2>Ingredientes</h2>
          <ul>
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient.id}>
                <span>{[ingredient.quantity, ingredient.unit].filter(Boolean).join(' ')}</span>
                <strong>{ingredient.name}</strong>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Preparo</h2>
          <ol>
            {recipe.steps.map((step) => (
              <li key={step.id}>
                <span>{step.instruction}</span>
                {step.durationMinutes ? <small>{step.durationMinutes} min</small> : null}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section className={styles.preparationHistory} aria-labelledby="preparation-history-title">
        <h2 id="preparation-history-title">Histórico de preparos</h2>
        {preparationHistory.length === 0 ? (
          <p>Nenhum preparo concluído ainda.</p>
        ) : (
          <ul>
            {preparationHistory.map((preparation) => (
              <li key={preparation.id}>
                <button
                  type="button"
                  onClick={() => void navigate(`/app/preparo/${preparation.id}`)}
                  aria-label={`Abrir preparo concluído em ${preparation.updatedAt.toLocaleDateString('pt-BR')}`}
                >
                  <span>
                    {preparation.updatedAt.toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  <strong>
                    Concluído por {preparation.completedBy?.authorName ?? 'participante do grupo'}
                  </strong>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}

export function RecipesPage() {
  const { selectedGroup } = useGroups();
  const { clearFeedback, error, recipes, status, warning } = useRecipes();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{
    active: boolean;
    aiData?: { draft: RecipeDraft; file?: File };
  }>({ active: false });
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const selectedRecipe = recipes.find((recipe) => recipe.id === selectedId) ?? null;

  function handleAiConfirm(preview: GeneratedRecipePreview, imageFile?: File) {
    setAiDialogOpen(false);
    const draft: RecipeDraft = {
      name: preview.name,
      servings: preview.servings ?? null,
      ingredients: preview.ingredients.map((ing) => ({
        id: crypto.randomUUID(),
        name: ing,
        quantity: '',
        unit: '',
      })),
      steps: preview.steps.map((step) => ({
        id: crypto.randomUUID(),
        instruction: step,
        durationMinutes: null,
      })),
    };

    setEditorState({ active: true, aiData: { draft, file: imageFile } });
  }

  const aiDialog = aiDialogOpen ? (
    <AIGeneratorDialog onClose={() => setAiDialogOpen(false)} onConfirm={handleAiConfirm} />
  ) : null;

  if (!selectedGroup) {
    return (
      <StatusView
        kind="empty"
        title="Crie uma cozinha primeiro"
        description="Toda receita pertence a um grupo privado."
      >
        <Link to="/app">Ir para grupos</Link>
      </StatusView>
    );
  }

  if (editorState.active) {
    return (
      <>
        <RecipeEditor
          recipe={selectedRecipe}
          initialAiData={editorState.aiData}
          onClose={() => {
            setEditorState({ active: false });
            clearFeedback();
          }}
          onOpenAiDialog={() => setAiDialogOpen(true)}
        />
        {aiDialog}
      </>
    );
  }

  if (selectedRecipe) {
    return (
      <RecipeDetail
        recipe={selectedRecipe}
        onEdit={() => setEditorState({ active: true })}
        onClose={() => setSelectedId(null)}
      />
    );
  }

  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Acervo privado</p>
          <h1>Receitas de {selectedGroup.name}</h1>
          <p>Ingredientes e etapas na ordem certa, disponíveis para todo o grupo.</p>
        </div>
        <div className={styles.headerActions}>
          <Button icon="add" onClick={() => setEditorState({ active: true })}>
            Nova receita
          </Button>
        </div>
      </header>

      {aiDialog}

      {error || warning ? (
        <div className={styles.feedback} role={error ? 'alert' : 'status'}>
          {error ?? warning}
          <button type="button" onClick={clearFeedback}>
            Fechar
          </button>
        </div>
      ) : null}

      {status === 'loading' ? (
        <StatusView
          kind="loading"
          title="Abrindo o caderno"
          description="Carregando as receitas deste grupo."
        />
      ) : recipes.length === 0 ? (
        <div className={styles.emptyRecipes}>
          <span>01</span>
          <h2>Comece pela receita que reúne todo mundo.</h2>
          <p>Você pode adicionar a imagem depois sem perder os outros campos.</p>
          <div
            style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'center' }}
          >
            <Button variant="secondary" icon="edit" onClick={() => setAiDialogOpen(true)}>
              Gerar com IA
            </Button>
            <Button icon="add" onClick={() => setEditorState({ active: true })}>
              Criar primeira receita
            </Button>
          </div>
        </div>
      ) : (
        <ul className={styles.recipeList}>
          {recipes.map((recipe, index) => (
            <li key={recipe.id} style={{ '--recipe-index': index } as CSSProperties}>
              <button type="button" onClick={() => setSelectedId(recipe.id)}>
                {recipe.image ? (
                  <img src={recipe.image.url} alt="" />
                ) : (
                  <span className={styles.listIndex}>{String(index + 1).padStart(2, '0')}</span>
                )}
                <span className={styles.recipeIdentity}>
                  <strong>{recipe.name}</strong>
                  <small>
                    {recipe.ingredients.length} ingredientes · {recipe.steps.length} etapas
                  </small>
                </span>
                <span className={styles.recipeMeta}>
                  {recipe.servings ? `${recipe.servings} porções` : 'Porções livres'}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
