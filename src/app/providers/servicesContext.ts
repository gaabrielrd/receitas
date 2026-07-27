import { createContext, useContext } from 'react';

import type { AppServices } from './services';

export const ServicesContext = createContext<AppServices | null>(null);

export function useAppServices() {
  const services = useContext(ServicesContext);

  if (!services) {
    throw new Error('useAppServices deve ser usado dentro de AppProviders.');
  }

  return services;
}
