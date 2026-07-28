import { Button, Dropdown, Icon } from '@/shared/components';
import { ThemeSelector } from '@/features/themes';

import { useAuth } from '../authContext';
import styles from './Auth.module.css';

export function AccountSummary() {
  const { operation, operationError, session, signOut } = useAuth();

  if (session.status !== 'authenticated') return null;

  const isSigningOut = operation === 'signing-out';
  const initial = session.profile.displayName.charAt(0).toLocaleUpperCase('pt-BR');

  const trigger = (
    <div className={styles.accountTrigger}>
      {session.profile.photoUrl ? (
        <img src={session.profile.photoUrl} alt="" referrerPolicy="no-referrer" />
      ) : (
        <span className={styles.avatarFallback} aria-hidden="true">
          {initial}
        </span>
      )}
      <span className={styles.triggerName}>{session.profile.displayName}</span>
      <Icon name="expand_more" size="small" />
    </div>
  );

  return (
    <div className={styles.accountArea}>
      <Dropdown align="right" trigger={trigger}>
        <div className={styles.dropdownContent}>
          <div className={styles.profileHeader}>
            <strong>{session.profile.displayName}</strong>
            <small>{session.profile.email}</small>
          </div>

          <div className={styles.menuDivider} />

          <div className={styles.themeSection}>
            <ThemeSelector />
          </div>

          <div className={styles.menuDivider} />

          <Button
            variant="secondary"
            className={styles.signOutButton}
            disabled={isSigningOut}
            onClick={() => void signOut()}
          >
            <Icon name="logout" size="small" />
            {isSigningOut ? 'Saindo…' : 'Sair da conta'}
          </Button>

          {operationError ? (
            <p className={styles.accountError} role="alert">
              {operationError}
            </p>
          ) : null}
        </div>
      </Dropdown>
    </div>
  );
}
