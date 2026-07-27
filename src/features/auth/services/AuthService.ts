import type { AuthProfile } from '../model';

export type SignInResult =
  { profile: AuthProfile; status: 'authenticated' } | { status: 'cancelled' };

export interface SessionObserver {
  error: (error: unknown) => void;
  next: (profile: AuthProfile | null) => void;
}

export interface AuthService {
  observeSession: (observer: SessionObserver) => () => void;
  signInWithGoogle: () => Promise<SignInResult>;
  signOut: () => Promise<void>;
}

export class AuthFlowError extends Error {
  public readonly code: string;

  public constructor(message: string, code: string) {
    super(message);
    this.name = 'AuthFlowError';
    this.code = code;
  }
}
