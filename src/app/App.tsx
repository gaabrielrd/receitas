import { NavLink, Outlet } from 'react-router-dom';

import { ErrorBoundary, Icon, StatusView } from '@/shared/components';
import { useAuth } from '@/features/auth';

import { ConnectivityStatus } from './ConnectivityStatus';
import styles from './App.module.css';

const PROJECT_NAME = 'Receitas';

export function App() {
  const { session } = useAuth();
  const privateLink = session.status === 'authenticated';

  return (
    <div className={styles.app}>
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

        <nav aria-label="Navegação principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? styles.activeLink : styles.navLink)}
          >
            Início
          </NavLink>
          <NavLink
            to={privateLink ? '/app' : '/entrar'}
            className={({ isActive }) => (isActive ? styles.activeLink : styles.navLink)}
          >
            {privateLink ? 'Minha cozinha' : 'Entrar'}
          </NavLink>
        </nav>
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
