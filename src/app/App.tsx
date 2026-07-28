import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

import { ErrorBoundary, Icon, StatusView } from '@/shared/components';
import { AccountSummary, useAuth } from '@/features/auth';

import { ConnectivityStatus } from './ConnectivityStatus';
import styles from './App.module.css';

const PROJECT_NAME = 'Receitas';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export function App() {
  const { session } = useAuth();
  const isAuthenticated = session.status === 'authenticated';

  return (
    <div className={styles.app}>
      <ScrollToTop />
      <a className={styles.skipLink} href="#conteudo-principal">
        Pular para o conteúdo
      </a>

      <header className={styles.header}>
        <NavLink className={styles.brand} to="/" aria-label="Receitas — início">
          <span className={styles.brandMark}>
            <Icon name="soup_kitchen" />
          </span>
          <span>{PROJECT_NAME}</span>
        </NavLink>

        {isAuthenticated ? (
          <AccountSummary />
        ) : (
          <nav aria-label="Navegação principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? styles.activeLink : styles.navLink)}
            >
              Início
            </NavLink>
            <NavLink
              to="/entrar"
              className={({ isActive }) => (isActive ? styles.activeLink : styles.navLink)}
            >
              Entrar
            </NavLink>
          </nav>
        )}
      </header>

      <ConnectivityStatus />

      <main id="conteudo-principal" className={styles.content} tabIndex={-1}>
        <ErrorBoundary
          fallback={
            <StatusView
              kind="error"
              title="Algo saiu do ponto"
              description="Atualize a página para tentar carregar o conteúdo novamente."
            />
          }
        >
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className={styles.footer}>
        <span>{PROJECT_NAME}</span>
        <span>Feito para cozinhar em companhia.</span>
      </footer>
    </div>
  );
}
