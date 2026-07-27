import type { ThemeId } from '../model';

export interface ThemePreferenceObserver {
  error: (error: unknown) => void;
  next: (themeId: ThemeId | null) => void;
}

export interface ThemePreferencesService {
  observeTheme: (userId: string, observer: ThemePreferenceObserver) => () => void;
  saveTheme: (userId: string, themeId: ThemeId) => Promise<void>;
}

export class ThemePreferencesError extends Error {
  public readonly code: string;

  public constructor(message: string, code: string) {
    super(message);
    this.name = 'ThemePreferencesError';
    this.code = code;
  }
}
