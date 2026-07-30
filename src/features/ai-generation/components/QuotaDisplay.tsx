import { useEffect, useState, useMemo } from 'react';
import { AIGenerationService } from '../services/AIGenerationService';
import { useAppServices } from '../../../app/providers/servicesContext';
import type { Quota } from '../services/AIGenerationService';
import { Icon } from '../../../shared/components/Icon';
import styles from './AIGenerator.module.css';

export function QuotaDisplay() {
  const [quota, setQuota] = useState<Quota | null>(null);
  const { functions, auth, database, files } = useAppServices();
  const aiGenerationService = useMemo(
    () => new AIGenerationService(functions.client, auth.client, database.client, files.client),
    [functions.client, auth.client, database.client, files.client],
  );

  useEffect(() => {
    const unsubscribe = aiGenerationService.subscribeToQuota(setQuota);
    return () => unsubscribe();
  }, [aiGenerationService]);

  if (!quota) return null;

  const recipesTotal = quota.recipesUsed + quota.recipesReserved;
  const imagesTotal = quota.imagesUsed + quota.imagesReserved;

  const recipesExhausted = recipesTotal >= 10;
  const imagesExhausted = imagesTotal >= 5;

  return (
    <div className={styles.quotaContainer}>
      <div className={styles.quotaRow}>
        <span className={styles.quotaLabel}>
          <Icon name="edit" /> Receitas mensais (Free)
        </span>
        <span className={`${styles.quotaValue} ${recipesExhausted ? styles.exhausted : ''}`}>
          {recipesTotal} / 10
        </span>
      </div>
      <div className={styles.quotaRow}>
        <span className={styles.quotaLabel}>
          <Icon name="add" /> Imagens mensais (Free)
        </span>
        <span className={`${styles.quotaValue} ${imagesExhausted ? styles.exhausted : ''}`}>
          {imagesTotal} / 5
        </span>
      </div>
    </div>
  );
}
