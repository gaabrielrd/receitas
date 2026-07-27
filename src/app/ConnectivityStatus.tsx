import { Icon } from '@/shared/components';
import { useOnlineStatus } from '@/shared/hooks';

import styles from './App.module.css';

export function ConnectivityStatus() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className={styles.offlineNotice} role="status">
      <Icon name="cloud_off" size="small" />
      Você está offline. Algumas ações ficarão disponíveis quando a conexão voltar.
    </div>
  );
}
