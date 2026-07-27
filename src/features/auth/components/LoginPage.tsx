import { Button, Icon } from '@/shared/components';

import { useAuth } from '../authContext';
import styles from './Auth.module.css';

export function LoginPage() {
  const { clearOperationError, operation, operationError, signInWithGoogle } = useAuth();
  const isOpeningProvider = operation === 'signing-in';

  const startSignIn = () => {
    clearOperationError();
    void signInWithGoogle();
  };

  return (
    <div className={styles.loginPage}>
      <section className={styles.loginIntro} aria-labelledby="login-title">
        <p className={styles.eyebrow}>Sua cozinha compartilhada</p>
        <h1 id="login-title">Entre para cozinhar em companhia.</h1>
        <p>
          Use sua conta Google para acessar receitas e, nas próximas fases, acompanhar cada preparo
          com seu grupo.
        </p>
      </section>

      <section className={styles.loginAction} aria-labelledby="access-title">
        <div>
          <span className={styles.actionIcon}>
            <Icon name="shield_person" size="large" />
          </span>
          <p className={styles.actionLabel}>Acesso protegido</p>
          <h2 id="access-title">Continuar com Google</h2>
          <p className={styles.actionDescription}>
            Usaremos somente seu nome, e-mail e foto para identificar suas ações no grupo.
          </p>
        </div>

        {operationError ? (
          <div className={styles.inlineError} role="alert">
            <Icon name="error" size="small" />
            <span>{operationError}</span>
          </div>
        ) : null}

        <Button className={styles.googleButton} disabled={isOpeningProvider} onClick={startSignIn}>
          <Icon name={isOpeningProvider ? 'progress_activity' : 'login'} size="small" />
          {isOpeningProvider ? 'Abrindo o Google…' : 'Entrar com Google'}
        </Button>

        <p className={styles.privacyNote}>
          O Receitas não recebe sua senha e não armazena tokens manualmente.
        </p>
      </section>
    </div>
  );
}
