import styles from './App.module.css';

const PROJECT_NAME = 'Receitas';

export function App() {
  return (
    <main className={styles.app}>
      <header className={styles.header}>
        <h1>{PROJECT_NAME}</h1>
        <p className={styles.status}>
          <span className={styles.dot} aria-hidden="true" />O projeto está pronto para sua primeira
          feature.
        </p>
      </header>
    </main>
  );
}
