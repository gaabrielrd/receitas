import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { AppProviders } from '@/app/providers';
import { FakeAuthService, type AuthProfile } from '@/features/auth';
import { FakeGroupsService } from '@/features/groups';
import { FakeRecipesService } from '@/features/recipes';
import { FakeThemePreferencesService } from '@/features/themes';
import { createFakeAppServices } from '@/test/fakes';

import { appRoutes } from '../routes';

const profile: AuthProfile = {
  uid: 'ana',
  displayName: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
};

function renderRoute(route = '/', initialProfile: AuthProfile | null = null) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [route] });
  const authService = new FakeAuthService({ initialProfile });

  return {
    user: userEvent.setup(),
    ...render(
      <AppProviders
        authService={authService}
        groupsService={new FakeGroupsService()}
        recipesService={new FakeRecipesService()}
        services={createFakeAppServices()}
        themePreferencesService={new FakeThemePreferencesService()}
      >
        <RouterProvider router={router} />
      </AppProviders>,
    ),
  };
}

describe('App', () => {
  it('abre o shell público com entrada para o Google', () => {
    renderRoute();

    expect(screen.getByRole('link', { name: 'Receitas — início' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sua próxima receita começa aqui.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar com Google' })).toHaveAttribute(
      'href',
      '/entrar',
    );
  });

  it('abre a área autenticada e apresenta a identidade ativa', async () => {
    renderRoute('/app', profile);

    expect(await screen.findByLabelText('Área compartilhada')).toBeInTheDocument();
    expect(screen.getByText('Ana Cozinha')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Reúna quem vai cozinhar' }),
    ).toBeInTheDocument();
  });

  it('oferece retorno ao início em uma rota desconhecida', () => {
    renderRoute('/nao-existe');

    expect(
      screen.getByRole('heading', { name: 'Esta página não está na receita' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
  });
});
