import { FirebaseError } from 'firebase/app';
import {
  browserLocalPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore';

import { parseAuthProfile, type AuthProfile } from '../model';
import {
  AuthFlowError,
  type AuthService,
  type SessionObserver,
  type SignInResult,
} from './AuthService';

const cancelledCodes = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

const messagesByCode: Record<string, string> = {
  'auth/network-request-failed': 'A conexão falhou. Confira sua internet e tente novamente.',
  'auth/popup-blocked':
    'O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.',
  'auth/unauthorized-domain': 'Este endereço ainda não está autorizado no Firebase Authentication.',
  'firestore/permission-denied':
    'Não foi possível preparar seu perfil. Tente novamente em instantes.',
  'permission-denied': 'Não foi possível preparar seu perfil. Tente novamente em instantes.',
};

export function toAuthFlowError(error: unknown) {
  if (error instanceof AuthFlowError) {
    return error;
  }

  const code = error instanceof FirebaseError ? error.code : 'auth/unknown';
  return new AuthFlowError(
    messagesByCode[code] ?? 'Não foi possível concluir o acesso. Tente novamente.',
    code,
  );
}

function isCancelled(error: unknown) {
  return error instanceof FirebaseError && cancelledCodes.has(error.code);
}

export class FirebaseAuthService implements AuthService {
  private readonly auth: Auth;
  private readonly database: Firestore;
  private readonly provider = new GoogleAuthProvider();

  public constructor(auth: Auth, database: Firestore) {
    this.auth = auth;
    this.database = database;
    this.provider.setCustomParameters({ prompt: 'select_account' });
  }

  public observeSession(observer: SessionObserver) {
    let active = true;

    const unsubscribe = onAuthStateChanged(
      this.auth,
      (user) => {
        if (!user) {
          observer.next(null);
          return;
        }

        void this.syncProfile(user)
          .then((profile) => {
            if (active) observer.next(profile);
          })
          .catch((error: unknown) => {
            if (active) observer.error(toAuthFlowError(error));
          });
      },
      (error) => observer.error(toAuthFlowError(error)),
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }

  public async signInWithGoogle(): Promise<SignInResult> {
    let signedIn = false;

    try {
      await setPersistence(this.auth, browserLocalPersistence);
      const credential = await signInWithPopup(this.auth, this.provider);
      signedIn = true;
      const profile = await this.syncProfile(credential.user);
      return { profile, status: 'authenticated' };
    } catch (error) {
      if (isCancelled(error)) {
        return { status: 'cancelled' };
      }

      if (signedIn) {
        await firebaseSignOut(this.auth).catch(() => undefined);
      }

      throw toAuthFlowError(error);
    }
  }

  public async signOut() {
    try {
      await firebaseSignOut(this.auth);
    } catch (error) {
      throw toAuthFlowError(error);
    }
  }

  private async syncProfile(user: User): Promise<AuthProfile> {
    const profile = parseAuthProfile(user);

    await setDoc(
      doc(this.database, 'profiles', profile.uid),
      {
        uid: profile.uid,
        name: profile.displayName,
        email: profile.email,
        photoUrl: profile.photoUrl,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return profile;
  }
}
