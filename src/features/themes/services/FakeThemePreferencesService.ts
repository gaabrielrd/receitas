import type { ThemeId } from '../model';
import type { ThemePreferenceObserver, ThemePreferencesService } from './ThemePreferencesService';

export interface FakeThemePreferencesServiceOptions {
  initialTheme?: ThemeId | null;
  saveError?: Error | null;
}

export class FakeThemePreferencesService implements ThemePreferencesService {
  private observer: ThemePreferenceObserver | null = null;
  private saveError: Error | null;
  private themeId: ThemeId | null;

  public constructor(options: FakeThemePreferencesServiceOptions = {}) {
    this.themeId = options.initialTheme ?? null;
    this.saveError = options.saveError ?? null;
  }

  public observeTheme(_userId: string, observer: ThemePreferenceObserver) {
    this.observer = observer;
    observer.next(this.themeId);

    return () => {
      if (this.observer === observer) this.observer = null;
    };
  }

  public saveTheme(_userId: string, themeId: ThemeId) {
    if (this.saveError) return Promise.reject(this.saveError);
    this.themeId = themeId;
    return Promise.resolve();
  }

  public emitRemoteTheme(themeId: ThemeId | null) {
    this.themeId = themeId;
    this.observer?.next(themeId);
  }

  public failObservation(error: Error) {
    this.observer?.error(error);
  }

  public setSaveError(error: Error | null) {
    this.saveError = error;
  }

  public get savedTheme() {
    return this.themeId;
  }

  public get isObserved() {
    return this.observer !== null;
  }
}
