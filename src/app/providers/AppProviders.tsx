import { useMemo, type ReactNode } from 'react';

import { StatusView } from '@/shared/components';

import { readFirebaseConfig } from './firebaseConfig';
import { createFirebaseServices, type AppServices } from './services';
import { ServicesContext } from './servicesContext';

interface AppProvidersProps {
  children: ReactNode;
  environment?: Record<string, unknown>;
  services?: AppServices;
}

export function AppProviders({
  children,
  environment = import.meta.env,
  services: injectedServices,
}: AppProvidersProps) {
  const runtime = useMemo(() => {
    if (injectedServices) {
      return { ok: true as const, services: injectedServices };
    }

    const config = readFirebaseConfig(environment);
    if (!config.ok) {
      return config;
    }

    try {
      return { ok: true as const, services: createFirebaseServices(config.value) };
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
  }, [environment, injectedServices]);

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

  return <ServicesContext value={runtime.services}>{children}</ServicesContext>;
}
