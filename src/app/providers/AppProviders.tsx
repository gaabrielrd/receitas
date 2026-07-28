import { useMemo, type ReactNode } from 'react';

import { StatusView } from '@/shared/components';
import { AuthProvider, FirebaseAuthService, type AuthService } from '@/features/auth';
import { FirebaseGroupsService, GroupsProvider, type GroupsService } from '@/features/groups';
import { FirebaseRecipesService, RecipesProvider, type RecipesService } from '@/features/recipes';
import {
  FirebasePreparationsService,
  PreparationsProvider,
  type PreparationsService,
} from '@/features/preparations';
import {
  FirebaseThemePreferencesService,
  ThemeProvider,
  type ThemePreferencesService,
} from '@/features/themes';

import { readFirebaseConfig } from './firebaseConfig';
import { createFirebaseServices, type AppServices } from './services';
import { ServicesContext } from './servicesContext';

interface AppProvidersProps {
  authService?: AuthService;
  children: ReactNode;
  environment?: Record<string, unknown>;
  groupsService?: GroupsService;
  recipesService?: RecipesService;
  preparationsService?: PreparationsService;
  services?: AppServices;
  themePreferencesService?: ThemePreferencesService;
}

export function AppProviders({
  authService: injectedAuthService,
  children,
  environment = import.meta.env,
  groupsService: injectedGroupsService,
  recipesService: injectedRecipesService,
  preparationsService: injectedPreparationsService,
  services: injectedServices,
  themePreferencesService: injectedThemePreferencesService,
}: AppProvidersProps) {
  const runtime = useMemo(() => {
    if (injectedServices) {
      return {
        ok: true as const,
        authService:
          injectedAuthService ??
          new FirebaseAuthService(injectedServices.auth.client, injectedServices.database.client),
        services: injectedServices,
        groupsService:
          injectedGroupsService ??
          new FirebaseGroupsService(
            injectedServices.database.client,
            injectedServices.functions.client,
          ),
        recipesService:
          injectedRecipesService ??
          new FirebaseRecipesService(
            injectedServices.database.client,
            injectedServices.files.client,
          ),
        preparationsService:
          injectedPreparationsService ??
          new FirebasePreparationsService(injectedServices.database.client),
        themePreferencesService:
          injectedThemePreferencesService ??
          new FirebaseThemePreferencesService(injectedServices.database.client),
      };
    }

    const config = readFirebaseConfig(environment);
    if (!config.ok) {
      return config;
    }

    try {
      const services = createFirebaseServices(config.value);
      return {
        ok: true as const,
        authService:
          injectedAuthService ??
          new FirebaseAuthService(services.auth.client, services.database.client),
        services,
        groupsService:
          injectedGroupsService ??
          new FirebaseGroupsService(services.database.client, services.functions.client),
        recipesService:
          injectedRecipesService ??
          new FirebaseRecipesService(services.database.client, services.files.client),
        preparationsService:
          injectedPreparationsService ?? new FirebasePreparationsService(services.database.client),
        themePreferencesService:
          injectedThemePreferencesService ??
          new FirebaseThemePreferencesService(services.database.client),
      };
    } catch {
      return {
        ok: false as const,
        issue: {
          fields: [],
          title: 'Não foi possível iniciar os serviços',
          message: 'Confira a configuração pública do Firebase e tente novamente.',
        },
      };
    }
  }, [
    environment,
    injectedAuthService,
    injectedGroupsService,
    injectedRecipesService,
    injectedPreparationsService,
    injectedServices,
    injectedThemePreferencesService,
  ]);

  if (!runtime.ok) {
    return (
      <main className="configuration-error">
        <StatusView kind="error" title={runtime.issue.title} description={runtime.issue.message}>
          {runtime.issue.fields.length > 0 ? (
            <p>
              Revise: <code>{runtime.issue.fields.join(', ')}</code>
            </p>
          ) : null}
        </StatusView>
      </main>
    );
  }

  return (
    <ServicesContext value={runtime.services}>
      <AuthProvider service={runtime.authService}>
        <ThemeProvider service={runtime.themePreferencesService}>
          <GroupsProvider service={runtime.groupsService}>
            <RecipesProvider service={runtime.recipesService}>
              <PreparationsProvider service={runtime.preparationsService}>
                {children}
              </PreparationsProvider>
            </RecipesProvider>
          </GroupsProvider>
        </ThemeProvider>
      </AuthProvider>
    </ServicesContext>
  );
}
