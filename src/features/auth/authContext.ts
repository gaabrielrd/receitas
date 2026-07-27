import { createContext, useContext } from 'react';

import type { SessionState } from './model';

export type AuthOperation = 'idle' | 'signing-in' | 'signing-out';

export interface AuthContextValue {
  clearOperationError: () => void;
  operation: AuthOperation;
  operationError: string | null;
  retrySession: () => void;
  session: SessionState;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }

  return context;
}
