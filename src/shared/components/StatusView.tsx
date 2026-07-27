import type { ReactNode } from 'react';

import { Icon, type IconName } from './Icon';
import styles from './StatusView.module.css';

export type StatusKind = 'loading' | 'empty' | 'error' | 'offline';

const statusIcons: Record<StatusKind, IconName> = {
  loading: 'progress_activity',
  empty: 'inbox',
  error: 'error',
  offline: 'cloud_off',
};

interface StatusViewProps {
  children?: ReactNode;
  description: string;
  kind: StatusKind;
  title: string;
}

export function StatusView({ children, description, kind, title }: StatusViewProps) {
  const isUrgent = kind === 'error' || kind === 'offline';

  return (
    <section
      className={styles.status}
      data-kind={kind}
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
    >
      <span className={styles.icon}>
        <Icon name={statusIcons[kind]} size="large" />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
        {children}
      </div>
    </section>
  );
}
