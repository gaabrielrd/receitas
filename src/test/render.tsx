import { useState, type ReactElement, type ReactNode } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AppProviders } from '@/app/providers';
import { FakeAuthService } from '@/features/auth';
import { FakeGroupsService } from '@/features/groups';
import { FakeRecipesService } from '@/features/recipes';
import { FakeThemePreferencesService } from '@/features/themes';

import { createFakeAppServices } from './fakes';

/**
 * Wrapper para providers globais usados nos testes.
 * Adicione aqui os mesmos providers da aplicacao (tema, store, etc.).
 */
function AllProviders({ children }: { children: ReactNode }) {
  const [authService] = useState(() => new FakeAuthService());
  const [groupsService] = useState(() => new FakeGroupsService());
  const [recipesService] = useState(() => new FakeRecipesService());
  const [themePreferencesService] = useState(() => new FakeThemePreferencesService());

  return (
    <AppProviders
      authService={authService}
      groupsService={groupsService}
      recipesService={recipesService}
      services={createFakeAppServices()}
      themePreferencesService={themePreferencesService}
    >
      <MemoryRouter>{children}</MemoryRouter>
    </AppProviders>
  );
}

/**
 * Helper de render que ja embrulha o componente com os providers da app
 * e retorna uma instancia de userEvent pronta para uso.
 */
export function renderWithProviders(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: AllProviders, ...options }),
  };
}

// Reexporta os utilitarios do Testing Library por conveniencia.
export * from '@testing-library/react';
