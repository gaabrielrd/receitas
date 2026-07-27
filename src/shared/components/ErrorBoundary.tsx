import { Component, type ErrorInfo, type ReactNode } from 'react';

import { StatusView } from './StatusView';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <StatusView
            kind="error"
            title="Algo saiu do ponto"
            description="Não foi possível mostrar esta parte do aplicativo. Atualize a página e tente novamente."
          />
        )
      );
    }
    return this.props.children;
  }
}
