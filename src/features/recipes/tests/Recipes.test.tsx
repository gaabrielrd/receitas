import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider, FakeAuthService, type AuthProfile } from '@/features/auth';
import { FakeGroupsService, GroupsProvider, type FakeGroupSeed } from '@/features/groups';

import { RecipesPage } from '../components/RecipesPage';
import {
  MAX_RECIPE_IMAGE_BYTES,
  createRecipeDraft,
  validateRecipe,
  validateRecipeImage,
  type Recipe,
} from '../model';
import { RecipesProvider } from '../RecipesProvider';
import { FakeRecipesService, RecipesError } from '../services';
import {
  completePreparation,
  FakePreparationsService,
  PreparationsProvider,
  startPreparation,
  toggleIngredient,
  toggleStep,
} from '@/features/preparations';

vi.mock('../../ai-generation', async () => {
  const actual = await vi.importActual<typeof import('../../ai-generation')>('../../ai-generation');
  return {
    ...actual,
    AIGeneratorDialog: ({ onClose }: { onClose: () => void }) => (
      <div role="dialog" aria-label="Gerar receita com IA">
        <button type="button" onClick={onClose}>
          Fechar gerador
        </button>
      </div>
    ),
  };
});

const profile: AuthProfile = {
  uid: 'ana',
  displayName: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
};

const group: FakeGroupSeed = { id: 'familia', name: 'Família', role: 'owner' };

function recipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'bolo',
    groupId: 'familia',
    name: 'Bolo de milho',
    servings: 8,
    ingredients: [{ id: 'i1', name: 'Milho', quantity: '2', unit: 'xícaras' }],
    steps: [{ id: 's1', instruction: 'Misture tudo.', durationMinutes: 5 }],
    authorId: 'ana',
    authorName: 'Ana Cozinha',
    revision: 1,
    image: null,
    createdAt: new Date('2026-07-27T12:00:00Z'),
    updatedAt: new Date('2026-07-27T12:00:00Z'),
    ...overrides,
  };
}

function renderRecipes(
  service = new FakeRecipesService(),
  preparationsService = new FakePreparationsService(),
) {
  return {
    service,
    user: userEvent.setup({ applyAccept: false }),
    ...render(
      <AuthProvider service={new FakeAuthService({ initialProfile: profile })}>
        <GroupsProvider service={new FakeGroupsService([group])}>
          <RecipesProvider service={service}>
            <PreparationsProvider service={preparationsService}>
              <MemoryRouter>
                <RecipesPage />
              </MemoryRouter>
            </PreparationsProvider>
          </RecipesProvider>
        </GroupsProvider>
      </AuthProvider>,
    ),
  };
}

describe('modelo de receita', () => {
  it('exige nome, ingrediente e etapa', () => {
    const errors = validateRecipe(createRecipeDraft());
    expect(errors.name).toBe('Informe o nome da receita.');
    expect(Object.values(errors.ingredients ?? {})).toContain('Informe o nome do ingrediente.');
    expect(Object.values(errors.steps ?? {})).toContain('Descreva esta etapa.');
  });

  it('limita upload a imagens JPEG, PNG ou WebP de 5 MiB', () => {
    expect(validateRecipeImage(new File(['foto'], 'foto.jpg', { type: 'image/jpeg' }))).toBeNull();
    expect(validateRecipeImage(new File(['texto'], 'nota.txt', { type: 'text/plain' }))).toMatch(
      /JPEG, PNG ou WebP/,
    );
    expect(
      validateRecipeImage(
        new File([new Uint8Array(MAX_RECIPE_IMAGE_BYTES + 1)], 'grande.png', {
          type: 'image/png',
        }),
      ),
    ).toMatch(/5 MiB/);
  });
});

describe('acervo de receitas', () => {
  it('abre e fecha o gerador de receita com IA a partir do editor', async () => {
    const { user } = renderRecipes();
    await user.click(await screen.findByRole('button', { name: 'Criar primeira receita' }));

    await user.click(screen.getByRole('button', { name: 'Gerar com IA' }));
    expect(screen.getByRole('dialog', { name: 'Gerar receita com IA' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Fechar gerador' }));
    expect(screen.queryByRole('dialog', { name: 'Gerar receita com IA' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nome da receita' })).toBeVisible();
  });

  it('foca o primeiro erro e cria receita mantendo a ordem escolhida', async () => {
    const { user } = renderRecipes();
    await user.click(await screen.findByRole('button', { name: 'Criar primeira receita' }));

    await user.click(screen.getByRole('button', { name: 'Criar receita' }));
    expect(screen.getByRole('textbox', { name: 'Nome da receita' })).toHaveFocus();

    await user.type(screen.getByRole('textbox', { name: 'Nome da receita' }), 'Pão caseiro');
    await user.type(screen.getByRole('textbox', { name: 'Ingrediente 1' }), 'Farinha');
    await user.type(screen.getByRole('textbox', { name: 'Etapa 1' }), 'Misture e asse.');
    await user.click(screen.getByRole('button', { name: 'Adicionar ingrediente' }));
    await user.type(screen.getByRole('textbox', { name: 'Ingrediente 2' }), 'Fermento');
    await user.click(screen.getAllByRole('button', { name: 'Mover ingrediente para cima' })[1]!);
    await user.click(screen.getByRole('button', { name: 'Criar receita' }));

    await user.click(await screen.findByRole('button', { name: /Pão caseiro/ }));
    const ingredients = screen.getByRole('heading', { name: 'Ingredientes' }).closest('section');
    const items = within(ingredients!).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Fermento');
    expect(items[1]).toHaveTextContent('Farinha');
  });

  it('preserva a edição local quando encontra conflito', async () => {
    const current = recipe();
    const latest = recipe({ name: 'Bolo atualizado', revision: 2 });
    const service = new FakeRecipesService([current]);
    const { user } = renderRecipes(service);

    await user.click(await screen.findByRole('button', { name: /Bolo de milho/ }));
    expect(screen.queryByRole('menuitem', { name: 'Editar' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mais ações da receita' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const name = screen.getByRole('textbox', { name: 'Nome da receita' });
    await user.clear(name);
    await user.type(name, 'Minha versão local');
    service.setOperationError(
      new RecipesError('Esta receita mudou em outro dispositivo.', 'recipes/conflict', latest),
    );
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('mudou em outro dispositivo');
    expect(name).toHaveValue('Minha versão local');
    expect(screen.getByRole('button', { name: 'Carregar versão atual' })).toBeVisible();
  });

  it('mantém o formulário quando a imagem é inválida', async () => {
    const { user } = renderRecipes();
    await user.click(await screen.findByRole('button', { name: 'Criar primeira receita' }));
    const name = screen.getByRole('textbox', { name: 'Nome da receita' });
    await user.type(name, 'Sopa');
    await user.upload(
      screen.getByLabelText(/JPEG, PNG ou WebP/),
      new File(['x'], 'x.txt', { type: 'text/plain' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('JPEG, PNG ou WebP');
    expect(name).toHaveValue('Sopa');
    const imageActions = screen.getByRole('group', { name: 'Ações da imagem' });
    expect(within(imageActions).getByRole('button', { name: 'Galeria IA' })).toBeVisible();
    expect(within(imageActions).getByRole('button', { name: 'Gerar Imagem' })).toBeVisible();
  });

  it('remove da lista uma receita excluída pelo autor', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { user } = renderRecipes(new FakeRecipesService([recipe()]));
    await user.click(await screen.findByRole('button', { name: /Bolo de milho/ }));
    expect(screen.queryByRole('menuitem', { name: 'Excluir' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mais ações da receita' }));
    await user.click(screen.getByRole('menuitem', { name: 'Excluir' }));
    await waitFor(() => expect(screen.queryByText('Bolo de milho')).not.toBeInTheDocument());
    confirm.mockRestore();
  });

  it('lista preparos concluídos no histórico da receita', async () => {
    const sourceRecipe = recipe();
    let preparation = startPreparation(
      'preparo-1',
      group.id,
      sourceRecipe,
      profile.uid,
      profile.displayName,
      new Date('2026-07-28T12:00:00Z'),
    );
    preparation = toggleIngredient(preparation, 'i1', profile.uid, profile.displayName);
    preparation = toggleStep(preparation, 's1', profile.uid, profile.displayName);
    preparation = completePreparation(preparation, profile.uid, profile.displayName);

    const { user } = renderRecipes(
      new FakeRecipesService([sourceRecipe]),
      new FakePreparationsService([preparation]),
    );
    await user.click(await screen.findByRole('button', { name: /Bolo de milho/ }));

    expect(screen.getByRole('heading', { name: 'Histórico de preparos' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Abrir preparo concluído/ })).toHaveTextContent(
      'Concluído por Ana Cozinha',
    );
  });
});
