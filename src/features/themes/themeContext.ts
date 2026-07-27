import { createContext, useContext } from 'react';

import type { ThemeId } from './model';

export type ThemeStatus = 'loading' | 'ready' | 'saving' | 'error';

export interface ThemeContextValue {
  error: string | null;
  selectTheme: (themeId: ThemeId) => Promise<void>;
  status: ThemeStatus;
  themeId: ThemeId;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme deve ser usado dentro de ThemeProvider.');
  return context;
}
