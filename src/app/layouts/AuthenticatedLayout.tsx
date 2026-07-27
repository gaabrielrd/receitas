import { NavLink, Outlet } from 'react-router-dom';

import { Icon } from '@/shared/components';
import { AccountSummary } from '@/features/auth';
import { ThemeSelector } from '@/features/themes';

import styles from '../App.module.css';

export function AuthenticatedLayout() {
  return (
    <section aria-label="Área compartilhada">
      <AccountSummary />
      <ThemeSelector />
      <div className={styles.contextLabel}>
        <Icon name="group" size="small" />
        Área compartilhada
      </div>
      <nav className={styles.workspaceNav} aria-label="Navegação da área compartilhada">
        <NavLink to="/app" end>
          Grupos
        </NavLink>
        <NavLink to="/app/receitas">Receitas</NavLink>
      </nav>
      <Outlet />
    </section>
  );
}
