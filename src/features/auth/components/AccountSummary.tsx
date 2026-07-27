import { Button, Icon } from '@/shared/components';

import { useAuth } from '../authContext';
import styles from './Auth.module.css';

export function AccountSummary() {
  const { operation, operationError, session, signOut } = useAuth();

  if (session.status !== 'authenticated') return null;

  const isSigningOut = operation === 'signing-out';
  const initial = session.profile.displayName.charAt(0).toLocaleUpperCase('pt-BR');

  return (
    <div className={styles.accountArea}>
      <div className={styles.accountIdentity}>
        {session.profile.photoUrl ? (
          <img src={session.profile.photoUrl} alt="" referrerPolicy="no-referrer" />
        ) : (
          <span className={styles.avatarFallback} aria-hidden="true">
            {initial}
          </span>
        )}
        <span>
          <strong>{session.profile.displayName}</strong>
          <small>{session.profile.email}</small>
        </span>
      </div>

      <Button
        variant="secondary"
        className={styles.signOutButton}
        disabled={isSigningOut}
        onClick={() => void signOut()}
      >
        <Icon name="logout" size="small" />
        {isSigningOut ? 'Saindo…' : 'Sair'}
      </Button>

      {operationError ? (
        <p className={styles.accountError} role="alert">
          {operationError}
        </p>
      ) : null}
    </div>
  );
}
