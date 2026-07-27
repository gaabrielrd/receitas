import { Icon, type IconName } from '@/shared/components';

import styles from '../App.module.css';

const foundations: { icon: IconName; label: string }[] = [
  { icon: 'route', label: 'Rotas pública e autenticada preparadas' },
  { icon: 'cloud_sync', label: 'Firebase isolado por ambiente' },
  { icon: 'install_desktop', label: 'PWA pronta para instalação' },
];

export function FoundationPage() {
  return (
    <div className={styles.foundationPage}>
      <section className={styles.intro} aria-labelledby="foundation-title">
        <p className={styles.eyebrow}>Cozinhar junto, sem perder o fio</p>
        <h1 id="foundation-title">Tudo no lugar para começar.</h1>
        <p className={styles.lead}>
          A base do Receitas está pronta. Na próxima fase, cada pessoa poderá entrar com sua conta e
          acessar os grupos compartilhados.
        </p>
      </section>

      <aside className={styles.readiness} aria-labelledby="readiness-title">
        <div className={styles.readinessHeader}>
          <span className={styles.readinessIcon}>
            <Icon name="skillet" size="large" />
          </span>
          <div>
            <p>Fundação técnica</p>
            <h2 id="readiness-title">Pronta para evoluir</h2>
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
          Próximo passo: autenticação com Google
        </p>
      </aside>
    </div>
  );
}
