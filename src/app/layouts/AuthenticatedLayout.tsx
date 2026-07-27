import { Outlet } from 'react-router-dom';

import { Icon } from '@/shared/components';

import styles from '../App.module.css';

export function AuthenticatedLayout() {
  return (
    <section aria-label="Área compartilhada">
      <div className={styles.contextLabel}>
        <Icon name="group" size="small" />
        Área compartilhada
      </div>
      <Outlet />
    </section>
  );
}
