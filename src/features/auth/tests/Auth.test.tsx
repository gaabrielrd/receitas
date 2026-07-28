import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { ThemeProvider, FakeThemePreferencesService } from '@/features/themes';

import { AuthProvider } from '../AuthProvider';
import { AccountSummary } from '../components/AccountSummary';
import { LoginPage } from '../components/LoginPage';
import { RequireAnonymous, RequireAuthentication } from '../components/SessionRoutes';
import { InvalidAuthProfileError, parseAuthProfile, type AuthProfile } from '../model';
import { AuthFlowError, FakeAuthService } from '../services';

const profile: AuthProfile = {
  uid: 'ana',
  displayName: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
};

function PrivatePage() {
  return (
    <>
      <AccountSummary />
      <h1>Conteúdo privado</h1>
    </>
  );
}

function renderAuthRoute(service: FakeAuthService, initialEntry = '/app') {
  const router = createMemoryRouter(
    [
      {
        element: <RequireAnonymous />,
        children: [{ path: '/entrar', element: <LoginPage /> }],
      },
      {
        element: <RequireAuthentication />,
        children: [{ path: '/app', element: <PrivatePage /> }],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return {
    user: userEvent.setup(),
    ...render(
      <AuthProvider service={service}>
        <ThemeProvider service={new FakeThemePreferencesService()}>
          <RouterProvider router={router} />
        </ThemeProvider>
      </AuthProvider>,
    ),
  };
}

describe('perfil autenticado', () => {
  it('normaliza o perfil mínimo recebido do Google', () => {
    expect(
      parseAuthProfile({
        uid: ' ana ',
        displayName: ' Ana Cozinha ',
        email: ' ana@example.com ',
        photoURL: null,
      }),
    ).toEqual(profile);
  });

  it('rejeita identidade incompleta antes de entrar no app', () => {
    expect(() =>
      parseAuthProfile({ uid: 'ana', displayName: null, email: 'ana@example.com' }),
    ).toThrow(InvalidAuthProfileError);
  });
});

describe('fluxo de sessão', () => {
  it('não mostra conteúdo privado enquanto restaura e preserva a sessão válida', async () => {
    const service = new FakeAuthService({ restoreImmediately: false });
    renderAuthRoute(service);

    expect(screen.getByRole('heading', { name: 'Verificando sua sessão' })).toBeInTheDocument();
    expect(screen.queryByText('Conteúdo privado')).not.toBeInTheDocument();

    act(() => service.restore(profile));

    expect(await screen.findByText('Conteúdo privado')).toBeInTheDocument();
  });

  it('redireciona visitante para a entrada e conclui o login', async () => {
    const service = new FakeAuthService();
    const { user } = renderAuthRoute(service);

    const loginButton = await screen.findByRole('button', { name: 'Entrar com Google' });
    await user.click(loginButton);

    expect(await screen.findByText('Conteúdo privado')).toBeInTheDocument();
    expect(screen.getByText('Ana Teste')).toBeInTheDocument();
  });

  it('mantém a entrada sem erro quando a pessoa cancela o Google', async () => {
    const service = new FakeAuthService({ signInResult: { status: 'cancelled' } });
    const { user } = renderAuthRoute(service, '/entrar');

    await user.click(await screen.findByRole('button', { name: 'Entrar com Google' }));

    expect(
      screen.getByRole('heading', { name: 'Entre para cozinhar em companhia.' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('explica uma falha e permite tentar o login novamente', async () => {
    const service = new FakeAuthService();
    service.setSignInError(new AuthFlowError('A conexão falhou. Tente novamente.', 'auth/network'));
    const { user } = renderAuthRoute(service, '/entrar');

    await user.click(await screen.findByRole('button', { name: 'Entrar com Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A conexão falhou. Tente novamente.',
    );

    service.setSignInError(null);
    await user.click(screen.getByRole('button', { name: 'Entrar com Google' }));

    expect(await screen.findByText('Conteúdo privado')).toBeInTheDocument();
  });

  it('remove o acesso privado depois do logout', async () => {
    const service = new FakeAuthService({ initialProfile: profile });
    const { user } = renderAuthRoute(service);

    await user.click(await screen.findByText('Ana Cozinha'));
    await user.click(await screen.findByRole('button', { name: /Sair/i }));

    expect(await screen.findByRole('button', { name: 'Entrar com Google' })).toBeInTheDocument();
    expect(screen.queryByText('Conteúdo privado')).not.toBeInTheDocument();
  });

  it('mantém a sessão e informa quando o logout falha', async () => {
    const service = new FakeAuthService({ initialProfile: profile });
    service.setSignOutError(new AuthFlowError('Não foi possível sair.', 'auth/network'));
    const { user } = renderAuthRoute(service);

    await user.click(await screen.findByText('Ana Cozinha'));
    await user.click(await screen.findByRole('button', { name: /Sair/i }));

    expect(screen.getByText('Conteúdo privado')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível sair.');
  });
});
