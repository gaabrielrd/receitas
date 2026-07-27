import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach } from 'vitest';

import { AuthProvider, FakeAuthService, useAuth, type AuthProfile } from '@/features/auth';

import { ThemeProvider } from '../ThemeProvider';
import { ThemeSelector } from '../components/ThemeSelector';
import { DEFAULT_THEME_ID, parseThemeId, THEMES } from '../model';
import { FakeThemePreferencesService, ThemePreferencesError } from '../services';

const profile: AuthProfile = {
  uid: 'ana',
  displayName: 'Ana Cozinha',
  email: 'ana@example.com',
  photoUrl: null,
};

function SignOutButton() {
  const { signOut } = useAuth();
  return <button onClick={() => void signOut()}>Encerrar sessão</button>;
}

function renderThemes(
  preferences = new FakeThemePreferencesService(),
  auth = new FakeAuthService({ initialProfile: profile }),
) {
  return {
    auth,
    preferences,
    user: userEvent.setup(),
    ...render(
      <AuthProvider service={auth}>
        <ThemeProvider service={preferences}>
          <ThemeSelector />
          <SignOutButton />
        </ThemeProvider>
      </AuthProvider>,
    ),
  };
}

afterEach(() => {
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('style');
});

describe('catálogo de temas', () => {
  it('oferece três temas claros e três escuros', () => {
    expect(THEMES).toHaveLength(6);
    expect(THEMES.filter((theme) => theme.mode === 'light')).toHaveLength(3);
    expect(THEMES.filter((theme) => theme.mode === 'dark')).toHaveLength(3);
  });

  it('rejeita identificadores desconhecidos', () => {
    expect(parseThemeId('roasted-coffee')).toBe('roasted-coffee');
    expect(parseThemeId('inventado')).toBeNull();
  });
});

describe('preferência de tema', () => {
  it('restaura o tema salvo no perfil', async () => {
    renderThemes(new FakeThemePreferencesService({ initialTheme: 'wood-stove' }));

    expect(await screen.findByText('Fogão a Lenha')).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('wood-stove'));
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('aplica e persiste uma nova escolha', async () => {
    const preferences = new FakeThemePreferencesService({ initialTheme: DEFAULT_THEME_ID });
    const { user } = renderThemes(preferences);

    await user.click(await screen.findByRole('radio', { name: /Café Torrado/ }));

    await waitFor(() => expect(preferences.savedTheme).toBe('roasted-coffee'));
    expect(document.documentElement.dataset.theme).toBe('roasted-coffee');
    expect(screen.getByRole('radio', { name: /Café Torrado/ })).toBeChecked();
  });

  it('acompanha uma alteração confirmada em outro dispositivo', async () => {
    const preferences = new FakeThemePreferencesService({ initialTheme: DEFAULT_THEME_ID });
    renderThemes(preferences);
    await waitFor(() => expect(preferences.isObserved).toBe(true));

    act(() => preferences.emitRemoteTheme('plum-fig'));

    expect(document.documentElement.dataset.theme).toBe('plum-fig');
    expect(screen.getByRole('radio', { name: /Ameixa e Figo/ })).toBeChecked();
  });

  it('restaura o último tema confirmado quando salvar falha', async () => {
    const preferences = new FakeThemePreferencesService({
      initialTheme: DEFAULT_THEME_ID,
      saveError: new ThemePreferencesError('Não foi possível salvar o tema.', 'themes/save'),
    });
    const { user } = renderThemes(preferences);

    await user.click(await screen.findByRole('radio', { name: /Pomodoro/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar o tema.');
    expect(document.documentElement.dataset.theme).toBe(DEFAULT_THEME_ID);
    expect(screen.getByRole('radio', { name: /Caderno de Receitas/ })).toBeChecked();
  });

  it('não reaproveita o tema anterior quando a leitura do perfil falha', async () => {
    const preferences = new FakeThemePreferencesService({ initialTheme: 'roasted-coffee' });
    renderThemes(preferences);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('roasted-coffee'));

    act(() =>
      preferences.failObservation(
        new ThemePreferencesError('Não foi possível carregar sua preferência.', 'themes/observe'),
      ),
    );

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe(DEFAULT_THEME_ID));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar sua preferência.',
    );
  });

  it('volta ao padrão quando a sessão termina', async () => {
    const { user } = renderThemes(
      new FakeThemePreferencesService({ initialTheme: 'fresh-lavender' }),
    );
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('fresh-lavender'));

    await user.click(screen.getByRole('button', { name: 'Encerrar sessão' }));

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe(DEFAULT_THEME_ID));
  });
});
