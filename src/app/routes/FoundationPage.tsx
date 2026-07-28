import { Link, Navigate } from 'react-router-dom';

import { Icon, type IconName } from '@/shared/components';
import { useAuth } from '@/features/auth';

import styles from '../App.module.css';

const foundations: { icon: IconName; label: string }[] = [
  { icon: 'shield_person', label: 'Acesso exclusivo com Google' },
  { icon: 'cloud_sync', label: 'Sessão restaurada com segurança' },
  { icon: 'install_desktop', label: 'Disponível no celular e computador' },
];

export function FoundationPage() {
  const { session } = useAuth();

  if (session.status === 'authenticated') {
    return <Navigate to="/app" replace />;
  }
  return (
    <div className={styles.foundationPage}>
      <section className={styles.intro} aria-labelledby="foundation-title">
        <p className={styles.eyebrow}>Cozinhar junto, sem perder o fio</p>
        <h1 id="foundation-title">Sua próxima receita começa aqui.</h1>
        <p className={styles.lead}>
          Entre com sua conta Google para manter sua identidade protegida e preparar o espaço que
          será compartilhado com seu grupo.
        </p>
        <Link className={styles.primaryLink} to="/entrar">
          Entrar com Google
          <Icon name="arrow_forward" size="small" />
        </Link>
      </section>

      <aside className={styles.readiness} aria-labelledby="readiness-title">
        <div className={styles.readinessHeader}>
          <span className={styles.readinessIcon}>
            <Icon name="skillet" size="large" />
          </span>
          <div>
            <p>Acesso e identidade</p>
            <h2 id="readiness-title">Seu lugar está protegido</h2>
          </div>
        </div>

        <ul className={styles.readinessList}>
          {foundations.map((item) => (
            <li key={item.label}>
              <Icon name={item.icon} size="small" />
              <span>{item.label}</span>
              <Icon name="check_circle" size="small" />
            </li>
          ))}
        </ul>

        <p className={styles.nextStep}>
          <Icon name="arrow_forward" size="small" />
          Próximo passo: criar seu primeiro grupo
        </p>
      </aside>
    </div>
  );
}
