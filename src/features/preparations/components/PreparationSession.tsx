import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { useGroups } from '@/features/groups';
import { Icon } from '@/shared/components/Icon';
import { ToastContainer } from '@/shared/components/Toast';

import { usePreparations } from '../preparationsContext';
import { canCompletePreparation } from '../model';
import { Timer } from './Timer';
import styles from './PreparationSession.module.css';

export function PreparationSession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedGroup } = useGroups();
  const {
    preparations,
    toasts,
    status,
    toggleIngredient,
    toggleStep,
    complete,
    reopen,
    dismissToast,
  } = usePreparations();
  const [reopenConfirm, setReopenConfirm] = useState(false);

  const preparation = preparations.find((p) => p.id === id);

  useEffect(() => {
    if (status === 'ready' && !preparation && selectedGroup) {
      void navigate('/app', { replace: true });
    }
  }, [status, preparation, navigate, selectedGroup]);

  if (status === 'loading') {
    return <div className={styles.loading}>Carregando sessão...</div>;
  }

  if (!preparation) {
    return null;
  }

  const isCompleted = preparation.status === 'completed';
  const canComplete = canCompletePreparation(preparation);

  const handleToggleIngredient = (ingredientId: string) => {
    if (isCompleted) return;
    toggleIngredient(preparation, ingredientId).catch(console.error);
  };

  const handleToggleStep = (stepId: string) => {
    if (isCompleted) return;
    toggleStep(preparation, stepId).catch(console.error);
  };

  const handleComplete = () => {
    if (canComplete) {
      complete(preparation).catch(console.error);
    }
  };

  const handleReopen = () => {
    if (reopenConfirm) {
      reopen(preparation)
        .then(() => setReopenConfirm(false))
        .catch(console.error);
    } else {
      setReopenConfirm(true);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button
          type="button"
          onClick={() => void navigate(-1)}
          className={styles.backButton}
          aria-label="Voltar"
        >
          <Icon name="arrow_back" />
        </button>
        <div className={styles.titleContainer}>
          <h1 className={styles.title}>{preparation.snapshot.name}</h1>
          {preparation.hasPendingWrites && (
            <span className={styles.pendingBadge} title="Alterações pendentes de sincronização">
              <Icon name="cloud_sync" /> Sincronizando…
            </span>
          )}
          {isCompleted && (
            <span className={styles.statusBadge}>
              <Icon name="check_circle" /> Concluído por {preparation.completedBy?.authorName}
            </span>
          )}
        </div>
      </header>

      <div className={styles.content}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Ingredientes</h2>
          <ul className={styles.list}>
            {preparation.snapshot.ingredients.map((ing) => {
              const checked = preparation.checkedIngredients.includes(ing.id);
              return (
                <li key={ing.id} className={`${styles.listItem} ${checked ? styles.checked : ''}`}>
                  <label className={styles.label}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={checked}
                      onChange={() => handleToggleIngredient(ing.id)}
                      disabled={isCompleted}
                    />
                    <span className={styles.itemText}>
                      {ing.quantity} {ing.unit} de {ing.name}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Preparo</h2>
          <ul className={styles.list}>
            {preparation.snapshot.steps.map((step) => {
              const checked = preparation.checkedSteps.includes(step.id);
              return (
                <li key={step.id} className={`${styles.listItem} ${checked ? styles.checked : ''}`}>
                  <label className={styles.label}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={checked}
                      onChange={() => handleToggleStep(step.id)}
                      disabled={isCompleted}
                    />
                    <span className={styles.itemText}>{step.instruction}</span>
                  </label>
                  {step.durationMinutes && step.durationMinutes > 0 && !isCompleted && !checked && (
                    <div className={styles.timerWrapper}>
                      <Timer durationMinutes={step.durationMinutes} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <footer className={styles.footer}>
        {!isCompleted ? (
          <button
            type="button"
            className={styles.primaryButton}
            disabled={!canComplete}
            onClick={handleComplete}
          >
            {canComplete ? 'Pronto para comer' : 'Conclua todos os itens'}
          </button>
        ) : (
          <div className={styles.reopenContainer}>
            {reopenConfirm ? (
              <>
                <span className={styles.confirmText}>
                  Tem certeza que deseja reabrir? O histórico será alterado.
                </span>
                <div className={styles.reopenActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={() => setReopenConfirm(false)}
                  >
                    Cancelar
                  </button>
                  <button type="button" className={styles.dangerButton} onClick={handleReopen}>
                    Sim, reabrir
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className={styles.secondaryButton} onClick={handleReopen}>
                <Icon name="undo" /> Reabrir sessão
              </button>
            )}
          </div>
        )}
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
