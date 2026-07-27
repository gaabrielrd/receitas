import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { AppProviders } from '@/app/providers';
import { createFakeAppServices } from '@/test/fakes';

import { appRoutes } from '../routes';

function renderRoute(route = '/') {
  const router = createMemoryRouter(appRoutes, { initialEntries: [route] });

  return {
    user: userEvent.setup(),
    ...render(
      <AppProviders services={createFakeAppServices()}>
        <RouterProvider router={router} />
      </AppProviders>,
    ),
  };
}

describe('App', () => {
  it('abre o shell público com o estado da fundação', () => {
    renderRoute();

    expect(screen.getByRole('link', { name: 'Receitas — início' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Tudo no lugar para começar.' }),
    ).toBeInTheDocument();
    expect(screen.getByText('PWA pronta para instalação')).toBeInTheDocument();
  });

  it('navega para a base da área autenticada sem importar uma feature futura', async () => {
    const { user } = renderRoute();

    await user.click(screen.getByRole('link', { name: 'Minha cozinha' }));

    expect(screen.getByLabelText('Área compartilhada')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sua cozinha compartilhada começa aqui' }),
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
