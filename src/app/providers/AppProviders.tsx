import { useMemo, type ReactNode } from 'react';

import { StatusView } from '@/shared/components';
import { AuthProvider, FirebaseAuthService, type AuthService } from '@/features/auth';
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
  services?: AppServices;
  themePreferencesService?: ThemePreferencesService;
}

export function AppProviders({
  authService: injectedAuthService,
  children,
  environment = import.meta.env,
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
  }, [environment, injectedAuthService, injectedServices, injectedThemePreferencesService]);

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
        <ThemeProvider service={runtime.themePreferencesService}>{children}</ThemeProvider>
      </AuthProvider>
    </ServicesContext>
  );
}
