import { useEffect } from 'react';
import { Icon } from './Icon';
import styles from './Toast.module.css';

export interface ToastMessage {
  id: string;
  authorName: string;
  action: string;
  at: Date;
}

interface ToastItemProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

export function ToastItem({ toast, onDismiss }: ToastItemProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const formattedTime = toast.at.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={styles.toast} role="status" aria-live="polite">
      <Icon name="cloud_sync" size="small" />
      <div className={styles.content}>
        <span className={styles.message}>
          <strong>{toast.authorName}</strong> {toast.action}
        </span>
        <span className={styles.time}>{formattedTime}</span>
      </div>
      <button
        type="button"
        className={styles.closeButton}
        aria-label="Fechar notificação"
        onClick={() => onDismiss(toast.id)}
      >
        ✕
      </button>
    </div>
  );
}

export interface ToastContainerProps {
  toasts: readonly ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className={styles.container}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
