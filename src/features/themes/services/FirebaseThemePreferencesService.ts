import { FirebaseError } from 'firebase/app';
import { doc, onSnapshot, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore';

import { isThemeId, parseThemeId, type ThemeId } from '../model';
import {
  ThemePreferencesError,
  type ThemePreferenceObserver,
  type ThemePreferencesService,
} from './ThemePreferencesService';

function toThemePreferencesError(error: unknown) {
  if (error instanceof ThemePreferencesError) return error;

  const code = error instanceof FirebaseError ? error.code : 'themes/unknown';
  const message =
    code === 'permission-denied' || code === 'firestore/permission-denied'
      ? 'Sua preferência de tema não pôde ser salva. Tente novamente.'
      : 'Não foi possível sincronizar seu tema. Confira sua conexão e tente novamente.';

  return new ThemePreferencesError(message, code);
}

export class FirebaseThemePreferencesService implements ThemePreferencesService {
  private readonly database: Firestore;

  public constructor(database: Firestore) {
    this.database = database;
  }

  public observeTheme(userId: string, observer: ThemePreferenceObserver) {
    return onSnapshot(
      doc(this.database, 'profiles', userId),
      (snapshot) => {
        if (snapshot.metadata.hasPendingWrites) return;
        observer.next(snapshot.exists() ? parseThemeId(snapshot.data().themeId) : null);
      },
      (error) => observer.error(toThemePreferencesError(error)),
    );
  }

  public async saveTheme(userId: string, themeId: ThemeId) {
    if (!userId.trim() || !isThemeId(themeId)) {
      throw new ThemePreferencesError('A preferência de tema é inválida.', 'themes/invalid');
    }

    try {
      await setDoc(
        doc(this.database, 'profiles', userId),
        { themeId, updatedAt: serverTimestamp() },
        { merge: true },
      );
    } catch (error) {
      throw toThemePreferencesError(error);
    }
  }
}
