import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { AuthContext, type AuthContextValue, type AuthOperation } from './authContext';
import type { SessionState } from './model';
import { AuthFlowError, type AuthService } from './services';

interface AuthProviderProps {
  children: ReactNode;
  service: AuthService;
}

function readableMessage(error: unknown) {
  return error instanceof AuthFlowError
    ? error.message
    : 'Não foi possível concluir esta ação. Tente novamente.';
}

export function AuthProvider({ children, service }: AuthProviderProps) {
  const [session, setSession] = useState<SessionState>({ status: 'restoring' });
  const [operation, setOperation] = useState<AuthOperation>('idle');
  const [operationError, setOperationError] = useState<string | null>(null);
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);

  useEffect(
    () =>
      service.observeSession({
        next: (profile) => {
          setOperationError(null);
          setSession(profile ? { profile, status: 'authenticated' } : { status: 'anonymous' });
        },
        error: (error) => {
          setSession({ message: readableMessage(error), status: 'error' });
        },
      }),
    [service, subscriptionVersion],
  );

  const signInWithGoogle = useCallback(async () => {
    setOperation('signing-in');
    setOperationError(null);

    try {
      const result = await service.signInWithGoogle();
      if (result.status === 'authenticated') {
        setSession({ profile: result.profile, status: 'authenticated' });
      }
    } catch (error) {
      setOperationError(readableMessage(error));
    } finally {
      setOperation('idle');
    }
  }, [service]);

  const signOut = useCallback(async () => {
    setOperation('signing-out');
    setOperationError(null);

    try {
      await service.signOut();
      setSession({ status: 'anonymous' });
    } catch (error) {
      setOperationError(readableMessage(error));
    } finally {
      setOperation('idle');
    }
  }, [service]);

  const retrySession = useCallback(() => {
    setOperationError(null);
    setSession({ status: 'restoring' });
    setSubscriptionVersion((version) => version + 1);
  }, []);

  const clearOperationError = useCallback(() => setOperationError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      clearOperationError,
      operation,
      operationError,
      retrySession,
      session,
      signInWithGoogle,
      signOut,
    }),
    [
      clearOperationError,
      operation,
      operationError,
      retrySession,
      session,
      signInWithGoogle,
      signOut,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
