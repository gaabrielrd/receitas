import { describe, it, expect } from 'vitest';
import {
  startPreparation,
  toggleIngredient,
  toggleStep,
  canCompletePreparation,
  completePreparation,
  reopenPreparation,
  detectRemoteAction,
  describePreparationChange,
} from './preparation';

describe('Preparation Model', () => {
  const dummyRecipe = {
    id: 'recipe-1',
    name: 'Bolo de Cenoura',
    servings: 8,
    ingredients: [
      { id: 'ing-1', name: 'Cenoura', quantity: '3', unit: 'unidades' },
      { id: 'ing-2', name: 'Açúcar', quantity: '2', unit: 'xícaras' },
    ],
    steps: [
      { id: 'step-1', instruction: 'Bata tudo no liquidificador', durationMinutes: null },
      { id: 'step-2', instruction: 'Asse por 40 min', durationMinutes: 40 },
    ],
  };

  it('inicia uma nova sessão corretamente', () => {
    const preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');

    expect(preparation.id).toBe('prep-1');
    expect(preparation.status).toBe('active');
    expect(preparation.snapshot.recipeId).toBe('recipe-1');
    expect(preparation.snapshot.ingredients).toEqual(dummyRecipe.ingredients);
    expect(preparation.checkedIngredients).toEqual([]);
    expect(preparation.checkedSteps).toEqual([]);
    expect(preparation.startedBy.authorId).toBe('user-1');
  });

  it('marca e desmarca ingredientes', () => {
    let preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');

    preparation = toggleIngredient(preparation, 'ing-1');
    expect(preparation.checkedIngredients).toContain('ing-1');

    preparation = toggleIngredient(preparation, 'ing-1');
    expect(preparation.checkedIngredients).not.toContain('ing-1');
  });

  it('marca e desmarca etapas', () => {
    let preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');

    preparation = toggleStep(preparation, 'step-2');
    expect(preparation.checkedSteps).toContain('step-2');

    preparation = toggleStep(preparation, 'step-2');
    expect(preparation.checkedSteps).not.toContain('step-2');
  });

  it('impede concluir sessão se houver pendências', () => {
    let preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');

    // Faltam itens
    expect(canCompletePreparation(preparation)).toBe(false);
    expect(() => completePreparation(preparation, 'user-1', 'User 1')).toThrow(/pendentes/i);

    // Marca todos os ingredientes e apenas o primeiro passo
    preparation = toggleIngredient(preparation, 'ing-1');
    preparation = toggleIngredient(preparation, 'ing-2');
    preparation = toggleStep(preparation, 'step-1');

    expect(canCompletePreparation(preparation)).toBe(false);

    // Marca o último passo
    preparation = toggleStep(preparation, 'step-2');
    expect(canCompletePreparation(preparation)).toBe(true);
  });

  it('conclui a sessão corretamente e torna imutável aos toggles', () => {
    let preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');
    preparation = toggleIngredient(preparation, 'ing-1');
    preparation = toggleIngredient(preparation, 'ing-2');
    preparation = toggleStep(preparation, 'step-1');
    preparation = toggleStep(preparation, 'step-2');

    preparation = completePreparation(preparation, 'user-1', 'User 1');
    expect(preparation.status).toBe('completed');
    expect(preparation.completedBy?.authorId).toBe('user-1');

    // Toggles devem ser ignorados se a sessão está concluída
    const toggledIng = toggleIngredient(preparation, 'ing-1');
    expect(toggledIng.checkedIngredients).toContain('ing-1'); // Não alterou
  });

  it('reabre a sessão', () => {
    let preparation = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'User 1');
    preparation = toggleIngredient(preparation, 'ing-1');
    preparation = toggleIngredient(preparation, 'ing-2');
    preparation = toggleStep(preparation, 'step-1');
    preparation = toggleStep(preparation, 'step-2');
    preparation = completePreparation(preparation, 'user-1', 'User 1');

    preparation = reopenPreparation(preparation);
    expect(preparation.status).toBe('active');
    expect(preparation.completedBy).toBeNull();
  });

  it('detecta ações remotas de outros usuários para notificações toast', () => {
    const prepInitial = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'Ana');
    const prepRemoteCheck = toggleIngredient(prepInitial, 'ing-1', 'user-2', 'Bruno');

    const remoteAction = detectRemoteAction(prepInitial, prepRemoteCheck, 'user-1');
    expect(remoteAction).not.toBeNull();
    expect(remoteAction?.authorName).toBe('Bruno');
    expect(remoteAction?.action).toBe('marcou "Cenoura"');

    // Ações do próprio usuário não devem gerar evento remoto
    const ownAction = detectRemoteAction(prepInitial, prepRemoteCheck, 'user-2');
    expect(ownAction).toBeNull();
  });

  it('descreve somente a intenção atômica de uma marcação', () => {
    const initial = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'Ana');
    const ingredient = toggleIngredient(initial, 'ing-1', 'user-1', 'Ana');
    const step = toggleStep(initial, 'step-2', 'user-1', 'Ana');

    expect(describePreparationChange(initial, ingredient)).toEqual({
      type: 'ingredient',
      itemId: 'ing-1',
      checked: true,
    });
    expect(describePreparationChange(initial, step)).toEqual({
      type: 'step',
      itemId: 'step-2',
      checked: true,
    });
  });

  it('rejeita uma gravação ambígua com vários itens alterados', () => {
    const initial = startPreparation('prep-1', 'group-1', dummyRecipe, 'user-1', 'Ana');
    const first = toggleIngredient(initial, 'ing-1');
    const second = toggleIngredient(first, 'ing-2');

    expect(() => describePreparationChange(initial, second)).toThrow(/ambígua/i);
  });
});
