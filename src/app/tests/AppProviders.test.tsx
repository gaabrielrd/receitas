import { render, screen } from '@testing-library/react';

import { FakeAuthService } from '@/features/auth';
import { FakeGroupsService } from '@/features/groups';
import { FakeRecipesService } from '@/features/recipes';
import { FakeThemePreferencesService } from '@/features/themes';

import { AppProviders, useAppServices } from '../providers';
import { createFakeAppServices } from '../../test/fakes';

function ServiceConsumer() {
  const services = useAppServices();
  return <p>Ambiente: {services.runtime.environment}</p>;
}

describe('AppProviders', () => {
  it('mostra um erro compreensível quando a configuração está ausente', () => {
    render(
      <AppProviders environment={{ MODE: 'development' }}>
        <p>Conteúdo privado</p>
      </AppProviders>,
    );

    expect(
      screen.getByRole('heading', { name: 'Configuração do Firebase incompleta' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Conteúdo privado')).not.toBeInTheDocument();
    expect(screen.getByText(/VITE_FIREBASE_API_KEY/)).toBeInTheDocument();
  });

  it('substitui todos os serviços por fakes em testes', () => {
    render(
      <AppProviders
        authService={new FakeAuthService()}
        groupsService={new FakeGroupsService()}
        recipesService={new FakeRecipesService()}
        services={createFakeAppServices()}
        themePreferencesService={new FakeThemePreferencesService()}
      >
        <ServiceConsumer />
      </AppProviders>,
    );

    expect(screen.getByText('Ambiente: test')).toBeInTheDocument();
  });
});
