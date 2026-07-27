import type { AuthProfile } from '../model';
import {
  AuthFlowError,
  type AuthService,
  type SessionObserver,
  type SignInResult,
} from './AuthService';

interface FakeAuthServiceOptions {
  initialProfile?: AuthProfile | null;
  restoreImmediately?: boolean;
  signInResult?: SignInResult;
}

const defaultProfile: AuthProfile = {
  uid: 'user-test',
  displayName: 'Ana Teste',
  email: 'ana@example.com',
  photoUrl: null,
};

export class FakeAuthService implements AuthService {
  private currentProfile: AuthProfile | null;
  private readonly options: FakeAuthServiceOptions;
  private readonly observers = new Set<SessionObserver>();
  private signInError: Error | null = null;
  private signOutError: Error | null = null;
  private signInResult: SignInResult;

  public constructor(options: FakeAuthServiceOptions = {}) {
    this.options = options;
    this.currentProfile = options.initialProfile ?? null;
    this.signInResult = options.signInResult ?? {
      profile: defaultProfile,
      status: 'authenticated',
    };
  }

  public observeSession(observer: SessionObserver) {
    this.observers.add(observer);

    if (this.options.restoreImmediately !== false) {
      queueMicrotask(() => observer.next(this.currentProfile));
    }

    return () => {
      this.observers.delete(observer);
    };
  }

  public async signInWithGoogle() {
    if (this.signInError) throw this.signInError;

    if (this.signInResult.status === 'authenticated') {
      this.currentProfile = this.signInResult.profile;
      this.emit(this.currentProfile);
    }

    return Promise.resolve(this.signInResult);
  }

  public async signOut() {
    if (this.signOutError) throw this.signOutError;
    this.currentProfile = null;
    this.emit(null);
    return Promise.resolve();
  }

  public restore(profile: AuthProfile | null) {
    this.currentProfile = profile;
    this.emit(profile);
  }

  public failRestoration(message = 'Não foi possível restaurar a sessão.') {
    const error = new AuthFlowError(message, 'auth/restore-failed');
    for (const observer of this.observers) observer.error(error);
  }

  public setSignInError(error: Error | null) {
    this.signInError = error;
  }

  public setSignInResult(result: SignInResult) {
    this.signInResult = result;
  }

  public setSignOutError(error: Error | null) {
    this.signOutError = error;
  }

  private emit(profile: AuthProfile | null) {
    for (const observer of this.observers) observer.next(profile);
  }
}
