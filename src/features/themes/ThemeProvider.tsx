import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/features/auth';

import { DEFAULT_THEME_ID, getTheme, type ThemeId } from './model';
import type { ThemePreferencesService } from './services';
import { ThemeContext, type ThemeContextValue, type ThemeStatus } from './themeContext';

interface ThemeProviderProps {
  children: ReactNode;
  service: ThemePreferencesService;
}

function readableMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível sincronizar seu tema. Tente novamente.';
}

export function ThemeProvider({ children, service }: ThemeProviderProps) {
  const { session } = useAuth();
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [status, setStatus] = useState<ThemeStatus>('ready');
  const [error, setError] = useState<string | null>(null);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const confirmedTheme = useRef<ThemeId>(DEFAULT_THEME_ID);

  useEffect(() => {
    if (session.status !== 'authenticated') return;

    return service.observeTheme(session.profile.uid, {
      next: (savedTheme) => {
        const nextTheme = savedTheme ?? DEFAULT_THEME_ID;
        confirmedTheme.current = nextTheme;
        setLoadedUserId(session.profile.uid);
        setThemeId(nextTheme);
        setStatus('ready');
        setError(null);
      },
      error: (observationError) => {
        confirmedTheme.current = DEFAULT_THEME_ID;
        setThemeId(DEFAULT_THEME_ID);
        setLoadedUserId(session.profile.uid);
        setStatus('error');
        setError(readableMessage(observationError));
      },
    });
  }, [service, session]);

  const hasLoadedAuthenticatedTheme =
    session.status === 'authenticated' && loadedUserId === session.profile.uid;
  const activeThemeId = hasLoadedAuthenticatedTheme ? themeId : DEFAULT_THEME_ID;
  const activeStatus =
    session.status === 'authenticated' && !hasLoadedAuthenticatedTheme ? 'loading' : status;
  const activeError = hasLoadedAuthenticatedTheme ? error : null;

  useLayoutEffect(() => {
    const theme = getTheme(activeThemeId);
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.style.colorScheme = theme.mode;

    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    themeColor?.setAttribute('content', theme.browserColor);
  }, [activeThemeId]);

  const selectTheme = useCallback(
    async (nextTheme: ThemeId) => {
      if (session.status !== 'authenticated' || nextTheme === activeThemeId) return;

      const previousTheme = confirmedTheme.current;
      setThemeId(nextTheme);
      setStatus('saving');
      setError(null);

      try {
        await service.saveTheme(session.profile.uid, nextTheme);
        confirmedTheme.current = nextTheme;
        setStatus('ready');
      } catch (saveError) {
        setThemeId(previousTheme);
        setStatus('error');
        setError(readableMessage(saveError));
      }
    },
    [activeThemeId, service, session],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      error: activeError,
      selectTheme,
      status: activeStatus,
      themeId: activeThemeId,
    }),
    [activeError, activeStatus, activeThemeId, selectTheme],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
