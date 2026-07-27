import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { Button, StatusView } from '@/shared/components';

import { useAuth } from '../authContext';

function SessionLoading() {
  return (
    <StatusView
      kind="loading"
      title="Verificando sua sessão"
      description="Estamos confirmando seu acesso antes de mostrar esta área."
    />
  );
}

function SessionError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <StatusView kind="error" title="Não foi possível verificar seu acesso" description={message}>
      <Button onClick={retry}>Tentar novamente</Button>
    </StatusView>
  );
}

function returnPath(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    ? value
    : '/app';
}

export function RequireAuthentication() {
  const { retrySession, session } = useAuth();
  const location = useLocation();

  if (session.status === 'restoring') return <SessionLoading />;
  if (session.status === 'error') {
    return <SessionError message={session.message} retry={retrySession} />;
  }
  if (session.status === 'anonymous') {
    return (
      <Navigate
        to="/entrar"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  return <Outlet />;
}

export function RequireAnonymous() {
  const { retrySession, session } = useAuth();
  const location = useLocation();
  const requestedPath = returnPath((location.state as { from?: unknown } | null)?.from);

  if (session.status === 'restoring') return <SessionLoading />;
  if (session.status === 'error') {
    return <SessionError message={session.message} retry={retrySession} />;
  }
  if (session.status === 'authenticated') {
    return <Navigate to={requestedPath} replace />;
  }

  return <Outlet />;
}
